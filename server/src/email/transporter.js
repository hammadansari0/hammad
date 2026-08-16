import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transporter = null;

if (config.smtp.configured) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.password,
    },
  });
}

export function getTransporter() {
  return transporter;
}
