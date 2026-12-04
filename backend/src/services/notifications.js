import Notification from '../models/Notification.js';

export function notify(user, type, title, message, link = '') {
  return Notification.create({ user, type, title, message, link });
}
