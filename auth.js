const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

router.post('/register',
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if(!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { email, password } = req.body;
    try{
      let user = await User.findOne({ email });
      if(user) return res.status(400).json({ message: 'Email already registered' });
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);
      user = new User({ email, passwordHash: hash });
      await user.save();
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
      res.json({ token, user: { id: user._id, email: user.email }});
    }catch(err){
      console.error(err);
      res.status(500).json({ message: 'Server error' });
    }
});

router.post('/login',
  body('email').isEmail(),
  body('password').exists(),
  async (req, res) => {
    const errors = validationResult(req);
    if(!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { email, password } = req.body;
    try{
      const user = await User.findOne({ email });
      if(!user) return res.status(400).json({ message: 'Invalid credentials' });
      const match = await bcrypt.compare(password, user.passwordHash);
      if(!match) return res.status(400).json({ message: 'Invalid credentials' });
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
      res.json({ token, user: { id: user._id, email: user.email }});
    }catch(err){
      console.error(err);
      res.status(500).json({ message: 'Server error' });
    }
});

router.get('/me', require('./../middleware/auth'), async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
