const ContactMessage = require('../models/ContactMessage');

exports.submitContactMessage = async (req, res, next) => {
  try {
    const { name, email, subject, message, type = 'Support', rating = null } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: 'All contact fields are required.' });
    }

    const allowedTypes = ['Support', 'Feedback', 'Complaint', 'Partnership'];
    const safeType = allowedTypes.includes(type) ? type : 'Support';
    const parsedRating =
      rating !== null && rating !== '' && !Number.isNaN(Number(rating))
        ? Math.min(5, Math.max(1, Number(rating)))
        : null;

    const created = await ContactMessage.create({
      name: name.trim(),
      email: email.trim(),
      type: safeType,
      rating: parsedRating,
      subject: subject.trim(),
      message: message.trim(),
    });
    res.status(201).json({
      message: 'Your submission has been received. Our civic support team will review it shortly.',
      contactMessage: created,
    });
  } catch (err) {
    next(err);
  }
};
