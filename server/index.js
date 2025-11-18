require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PORT = process.env.PORT || 4001;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment. See server/.env.example');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { 
  auth: {
    persistSession: false
  }
});

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));

// Create bucket if missing
app.post('/admin/create-bucket', async (req, res) => {
  const { bucket, public } = req.body || {};
  const bucketId = String(bucket || 'gift-cards');
  try {
    // check if exists
    const { data: list, error: listErr } = await supabase.storage.listBuckets();
    if (listErr) {
      console.error('listBuckets error', listErr);
      return res.status(500).json({ error: 'Failed to list buckets', details: listErr });
    }
    const exists = Array.isArray(list) && list.find(b => b.name === bucketId);
    if (exists) return res.json({ created: false, message: 'Bucket already exists', bucket: bucketId });

    const { data, error } = await supabase.storage.createBucket(bucketId, { public: !!public });
    if (error) {
      console.error('createBucket error', error);
      return res.status(500).json({ error: 'Failed to create bucket', details: error });
    }
    return res.json({ created: true, bucket: data });
  } catch (e) {
    console.error('Unexpected create-bucket error', e);
    return res.status(500).json({ error: 'Unexpected error', details: String(e) });
  }
});

// Generate signed URL for a path in gift-cards
app.get('/admin/signed-url', async (req, res) => {
  const path = req.query.path;
  const ttl = parseInt(req.query.ttl || '3600', 10);
  const bucket = String(req.query.bucket || 'gift-cards');
  if (!path) return res.status(400).json({ error: 'Missing path query param' });
  try {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(String(path), ttl);
    if (error) {
      console.error('createSignedUrl error', error);
      return res.status(500).json({ error: 'Failed to create signed URL', details: error });
    }
    return res.json({ signedUrl: data.signedUrl, expiresAt: data.expiresAt });
  } catch (e) {
    console.error('Unexpected signed-url error', e);
    return res.status(500).json({ error: 'Unexpected error', details: String(e) });
  }
});

app.listen(PORT, () => {
  console.log(`Admin helper server listening on http://localhost:${PORT}`);
});
