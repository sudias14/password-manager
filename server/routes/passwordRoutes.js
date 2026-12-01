import express from 'express';
import { requireAuth, getAuth } from '@clerk/express';
import Password from '../models/Password.js';
import { encrypt, decrypt } from '../utils/encrption.js';

const router = express.Router();

// Protect all password routes
router.use(requireAuth());

// Save password
router.post('/', async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { name, username, password } = req.body;

    if (!name || !username || !password) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const { encryptedData, iv } = encrypt(password);

    const newEntry = new Password({
      userId,
      name,
      username,
      password: encryptedData,
      iv
    });

    await newEntry.save();

    res.status(201).json({ message: 'Password saved' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to save password' });
  }
});

// Get passwords belonging to logged-in user
router.get('/', async (req, res) => {
  try {
    const { userId } = getAuth(req);

    const passwords = await Password.find({ userId });

    const decrypted = passwords.map(entry => ({
      ...entry._doc,
      password: decrypt(entry.password, entry.iv)
    }));

    res.json(decrypted);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve passwords' });
  }
});

// Delete password belonging to logged-in user
router.delete('/:id', async (req, res) => {
  try {
    const { userId } = getAuth(req);

    const deleted = await Password.findOneAndDelete({
      _id: req.params.id,
      userId
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Password not found' });
    }

    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete password' });
  }
});

export default router;
