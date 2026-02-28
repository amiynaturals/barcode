import nodemailer from 'nodemailer';

export async function sendEmail(options) {
  try {
    const gmailUser = process.env.GMAIL_USER;
    const gmailPassword = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPassword) {
      console.error('Gmail credentials not configured');
      return false;
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPassword,
      },
    });

    // Convert to array if single email
    const recipients = Array.isArray(options.to) ? options.to : [options.to];

    // Send email to all recipients
    const results = await Promise.all(
      recipients.map((to) =>
        transporter.sendMail({
          from: `"Amiy Naturals" <${gmailUser}>`,
          to: to,
          subject: options.subject,
          html: options.html,
        })
      )
    );

    // Check if all emails were sent successfully
    const allSuccess = results.every((result) => result.accepted.length > 0);
    return allSuccess;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}
