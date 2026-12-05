import express from 'express';
import { fetchBooks, fetchChapters } from './catalog.js';


const cors = require('cors');
app.use(cors());

const app = express();
app.use(express.static('public'));

app.get('/api/books', async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    res.json(await fetchBooks(page, req.query.q || ''));
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.get('/api/books/:id/chapters', async (req, res) => {
  try {
    res.json(await fetchChapters(req.params.id));
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('Running on http://localhost:3000'));