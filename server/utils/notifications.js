const Notification = require('../models/Notification');
const User = require('../models/User');

const notifyUsers = async (userIds, notification) => {
  const recipients = [...new Set(userIds.filter(Boolean).map(id => id.toString()))];
  if (recipients.length === 0) return;

  try {
    await Notification.insertMany(recipients.map(recipient => ({
      ...notification,
      recipient
    })));
  } catch (error) {
    console.error('Failed to create notifications:', error);
  }
};

const notifyAdmins = async (notification) => {
  try {
    const admins = await User.find({
      role: 'admin',
      isActive: { $ne: false }
    }).select('_id').lean();
    await notifyUsers(admins.map(admin => admin._id), notification);
  } catch (error) {
    console.error('Failed to find admins for notification:', error);
  }
};

module.exports = { notifyUsers, notifyAdmins };
