import express from 'express';

const app = express();
const PORT = process.env.PORT || 5000;

// Lets the server read JSON sent in request bodies
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hospital Management API is running');
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
