import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

const App = () => {
  const [allNotes, setAllNotes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [favorites, setFavorites] = useState([]);

  // Admin Form States
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [uploading, setUploading] = useState(false);

  // 1. Database se Notes fetch karna
  useEffect(() => {
    fetchNotes();
    fetchFavorites(); // Favorites bhi load karein
  }, []);

  const fetchNotes = async () => {
    const { data, error } = await supabase.from('notes').select('*').order('created_at', { ascending: false });
    if (!error) setAllNotes(data);
  };

  const fetchFavorites = async () => {
    // Is query mein hum 'notes' ka data join kar rahay hain
    const { data, error } = await supabase
      .from('favorites')
      .select(`
        id,
        notes ( id, title, subject, file_url )
      `);
    if (!error) setFavorites(data);
  };

  // 2. Admin Upload Logic
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title || !subject) return alert("Please fill all fields!");

    setUploading(true);
    try {
      const fileName = `${Date.now()}_${file.name}`;
      const { data: storageData, error: storageError } = await supabase.storage
        .from('study-materials')
        .upload(fileName, file);

      if (storageError) throw storageError;

      const { data: { publicUrl } } = supabase.storage
        .from('study-materials')
        .getPublicUrl(fileName);

      const { error: dbError } = await supabase
        .from('notes')
        .insert([{ title, subject, file_url: publicUrl }]);

      if (dbError) throw dbError;

      alert("Note Uploaded!");
      setTitle(''); setSubject(''); setFile(null);
      fetchNotes(); // List refresh karein
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  // 3. Favorite Toggle
  const toggleFavorite = async (note) => {
    const { error } = await supabase
      .from('favorites')
      .insert([{ note_id: note.id }]);
    
    if (!error) {
      fetchFavorites(); // Favorite folder update karein
    } else {
      alert("Shayad ye pehle se favorite hai!");
    }
  };

  const filteredNotes = allNotes.filter(note =>
    note.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ padding: '40px', fontFamily: 'Arial, sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>🎓 Advance Study Portal</h1>

      {/* ADMIN UPLOAD SECTION */}
      <div style={{ background: '#f4f4f4', padding: '20px', borderRadius: '10px', marginBottom: '30px', border: '2px dashed #ccc' }}>
        <h3>📤 Admin: Upload New Note</h3>
        <form onSubmit={handleUpload} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input type="text" placeholder="Note Title" value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} />
          <input type="text" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} style={inputStyle} />
          <input type="file" onChange={(e) => setFile(e.target.files[0])} style={inputStyle} />
          <button type="submit" disabled={uploading} style={btnStyle}>
            {uploading ? 'Uploading...' : 'Upload Now'}
          </button>
        </form>
      </div>

      <hr />

      {/* SEARCH BAR */}
      <input 
        type="text" 
        placeholder="🔍 Search by subject or title..." 
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{ margin: '20px 0', padding: '15px', width: '100%', borderRadius: '8px', border: '1px solid #ddd' }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px' }}>
        {/* ALL NOTES LIST */}
        <section>
          <h2>📚 All Notes</h2>
          {filteredNotes.length === 0 ? <p>No notes found.</p> : filteredNotes.map(note => (
            <div key={note.id} style={noteCardStyle}>
              <div>
                <h3 style={{ margin: '0 0 5px 0' }}>{note.title}</h3>
                <span style={{ background: '#e1e1e1', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>{note.subject}</span>
              </div>
              <div style={{ marginTop: '10px' }}>
                <a href={note.file_url} target="_blank" rel="noreferrer" style={linkStyle}>📖 View</a>
                <button onClick={() => toggleFavorite(note)} style={favBtnStyle}>⭐ Favorite</button>
              </div>
            </div>
          ))}
        </section>

        {/* FAVORITES FOLDER */}
        <section style={{ background: '#fff9c4', padding: '20px', borderRadius: '15px', height: 'fit-content', border: '1px solid #fbc02d' }}>
          <h2>📁 Saved Folder</h2>
          {favorites.length === 0 ? <p>Your folder is empty.</p> : favorites.map(fav => (
            <div key={fav.id} style={{ padding: '10px 0', borderBottom: '1px solid #f0e68c' }}>
              <strong>{fav.notes?.title}</strong>
              <br />
              <small><a href={fav.notes?.file_url} target="_blank" rel="noreferrer">Open File</a></small>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};

// Styles
const inputStyle = { padding: '10px', borderRadius: '5px', border: '1px solid #ccc', flex: '1', minWidth: '200px' };
const btnStyle = { padding: '10px 20px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' };
const noteCardStyle = { border: '1px solid #ddd', padding: '15px', borderRadius: '10px', marginBottom: '15px', backgroundColor: '#fff' };
const linkStyle = { textDecoration: 'none', color: '#007bff', fontWeight: 'bold', marginRight: '15px' };
const favBtnStyle = { background: 'none', border: '1px solid #ffd700', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer' };

export default App;