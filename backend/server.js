require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Replicate = require('replicate');

const app = express();
app.use(cors());
app.use(express.json());

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

app.post('/enhance', async (req, res) => {
  const { imageUrl } = req.body;

  if (!imageUrl) {
    return res.status(400).json({ error: 'No image URL provided' });
  }

  try {
    console.log('Starting upscale for:', imageUrl);

    const output = await replicate.run(
  'topazlabs/image-upscale',
  {
    input: {
      image: imageUrl,
      enhance_model: 'Standard V2',  // ✅ correct key
      upscale_factor: '4x',          // ✅ string, not number
      output_format: 'png',          // better quality than jpg
      face_enhancement: true,       // set true if your images have faces
    }
  }
);

    console.log('Upscale complete:', output);

    // Convert ReadableStream to buffer then to base64
    if (output && typeof output.getReader === 'function') {
      const reader = output.getReader();
      const chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }

      const buffer = Buffer.concat(chunks.map(c => Buffer.from(c)));
      const base64 = buffer.toString('base64');
      const dataUrl = `data:image/png;base64,${base64}`;

      console.log('Converted stream to base64 successfully');
      return res.json({ enhancedImage: dataUrl });
    }

    // Fallback if it's already a URL or array
    if (Array.isArray(output)) {
      return res.json({ enhancedImage: output[0].toString() });
    }

    return res.json({ enhancedImage: output.toString() });

  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ error: err.message });
  }
});



app.listen(5005, () => {
  console.log('Server running on http://localhost:5005');
});