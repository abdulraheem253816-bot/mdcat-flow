import React, { useState } from 'react';
import { supabase } from './supabaseClient';

const AdminUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title || !subject) return alert("Sari fields bharein!");

    setLoading(true);
    try {
      // 1. File ko Storage Bucket mein upload karna
      const fileName = `${Date.now()}_${file.name}`;
      const { data: storageData, error: storageError } = await supabase.storage
        .from('study-materials') // Jo bucket aapne banai thi
        .upload(fileName, file);

      if (storageError) throw storageError;

      // 2. Uploaded file ka Public URL lena
      const { data: { publicUrl } } = supabase.storage
        .from('study-materials')
        .getPublicUrl(fileName);

      // 3. Database (Notes Table) mein entry save karna
      const { error: dbError } = await supabase
        .from('notes')
        .insert([{ 
          title, 
          subject, 
          file_url: publicUrl 
        }]);

      if (dbError) throw dbError;

      alert("Note kamyabi se upload ho gaya!");
      setTitle('');
      setSubject('');
      setFile(null);
      onUploadSuccess(); // List refresh karne ke liye

    } catch (error) {
      console.error("Error:", error.message);
      alert("Kuch masla hua: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ background: '#eee', padding: '20px', borderRadius: '10px', marginBottom: '30px' }}>
      <h3>📤 Upload New Note (Admin Only)</h3>
      <form onSubmit={handleUpload}>
        <input type="text" placeholder="Title (e.g. Physics Ch 1)" value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} />
        <input type="text" placeholder="Subject (e.g. Physics)" value={subject} onChange={(e) => setSubject(e.target.value)} style={inputStyle} />
        <input type="file" onChange={(e) => setFile(e.target.files[0])} style={inputStyle} />
        <button type="submit" disabled={loading} style={btnStyle}>
          {loading ? 'Uploading...' : 'Upload & Save'}
        </button>
      </form>
    </div>
  );
};

const inputStyle = { display: 'block', margin: '10px 0', padding: '10px', width: '100%' };
const btnStyle = { padding: '10px 20px', background: '#28a745', color: 'white', border: 'none', cursor: 'pointer' };

export default AdminUpload;