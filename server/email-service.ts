import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY environment variable not set - email notifications will be disabled");
}

const mailService = new MailService();
if (process.env.SENDGRID_API_KEY) {
  mailService.setApiKey(process.env.SENDGRID_API_KEY);
}

export interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn('SendGrid API key not configured - skipping email notification');
    return false;
  }

  try {
    await mailService.send({
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text || '',
      html: params.html || '',
    });
    console.log(`Email sent successfully to ${params.to}`);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export function generateMeetingConfirmationEmail(
  clientName: string,
  meetingTitle: string,
  meetingDate: string,
  meetingTime: string,
  duration: number,
  location: string,
  description?: string,
  organizerName?: string
): { subject: string; html: string; text: string } {
  const formattedDate = new Date(meetingDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const subject = `Meeting Confirmation: ${meetingTitle}`;
  
  const text = `
Hello ${clientName},

This is to confirm your upcoming meeting:

Meeting: ${meetingTitle}
Date: ${formattedDate}
Time: ${meetingTime}
Duration: ${duration} minutes
Location: ${location}
${description ? `\nDescription: ${description}` : ''}

${organizerName ? `This meeting has been scheduled by ${organizerName}.` : ''}

If you need to reschedule or have any questions, please let us know.

Best regards,
RIA MeetSync Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Meeting Confirmation</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #3b82f6; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
    .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
    .meeting-details { background-color: white; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; margin: 20px 0; }
    .detail-row { margin: 10px 0; }
    .label { font-weight: bold; color: #374151; }
    .value { color: #6b7280; }
    .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 14px; }
    .button { display: inline-block; background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Meeting Confirmation</h1>
  </div>
  
  <div class="content">
    <p>Hello <strong>${clientName}</strong>,</p>
    
    <p>This is to confirm your upcoming meeting. Please save this information for your records.</p>
    
    <div class="meeting-details">
      <h3 style="margin-top: 0; color: #3b82f6;">${meetingTitle}</h3>
      
      <div class="detail-row">
        <span class="label">📅 Date:</span>
        <span class="value">${formattedDate}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">🕐 Time:</span>
        <span class="value">${meetingTime}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">⏱️ Duration:</span>
        <span class="value">${duration} minutes</span>
      </div>
      
      <div class="detail-row">
        <span class="label">📍 Location:</span>
        <span class="value">${location}</span>
      </div>
      
      ${description ? `
      <div class="detail-row">
        <span class="label">📝 Description:</span>
        <span class="value">${description}</span>
      </div>
      ` : ''}
    </div>
    
    ${organizerName ? `<p><em>This meeting has been scheduled by ${organizerName}.</em></p>` : ''}
    
    <p>If you need to reschedule or have any questions, please don't hesitate to reach out.</p>
    
    <div class="footer">
      <p>Best regards,<br>
      <strong>RIA MeetSync Team</strong></p>
      
      <p style="font-size: 12px; margin-top: 20px;">
        This is an automated confirmation email from RIA MeetSync.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}

export function generateMeetingReminderEmail(
  clientName: string,
  meetingTitle: string,
  meetingDate: string,
  meetingTime: string,
  duration: number,
  location: string,
  description?: string,
  organizerName?: string
): { subject: string; html: string; text: string } {
  const formattedDate = new Date(meetingDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const subject = `🔔 Reminder: Meeting in 15 minutes - ${meetingTitle}`;
  
  const text = `
Hello ${clientName},

This is a friendly reminder that you have a meeting in 15 minutes:

Meeting: ${meetingTitle}
Date: ${formattedDate}
Time: ${meetingTime}
Duration: ${duration} minutes
Location: ${location}
${description ? `\nDescription: ${description}` : ''}

Please make sure you're ready to join at the scheduled time.

${organizerName ? `Meeting organized by ${organizerName}.` : ''}

Best regards,
RIA MeetSync Team
  `.trim();

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Meeting Reminder</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f59e0b; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
    .content { background-color: #fef3c7; padding: 30px; border-radius: 0 0 8px 8px; }
    .meeting-details { background-color: white; padding: 20px; border-radius: 8px; border-left: 4px solid #f59e0b; margin: 20px 0; }
    .detail-row { margin: 10px 0; }
    .label { font-weight: bold; color: #374151; }
    .value { color: #6b7280; }
    .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 14px; }
    .reminder-badge { background-color: #dc2626; color: white; padding: 8px 16px; border-radius: 20px; font-size: 14px; font-weight: bold; display: inline-block; margin: 15px 0; }
    .countdown { background-color: #fef2f2; color: #dc2626; padding: 15px; border-radius: 8px; text-align: center; font-weight: bold; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🔔 Meeting Reminder</h1>
    <div class="reminder-badge">Starting in 15 minutes!</div>
  </div>
  
  <div class="content">
    <p>Hello <strong>${clientName}</strong>,</p>
    
    <div class="countdown">
      ⏰ Your meeting is starting in <strong>15 minutes</strong>
    </div>
    
    <div class="meeting-details">
      <h3 style="margin-top: 0; color: #f59e0b;">${meetingTitle}</h3>
      
      <div class="detail-row">
        <span class="label">📅 Date:</span>
        <span class="value">${formattedDate}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">🕐 Time:</span>
        <span class="value">${meetingTime}</span>
      </div>
      
      <div class="detail-row">
        <span class="label">⏱️ Duration:</span>
        <span class="value">${duration} minutes</span>
      </div>
      
      <div class="detail-row">
        <span class="label">📍 Location:</span>
        <span class="value">${location}</span>
      </div>
      
      ${description ? `
      <div class="detail-row">
        <span class="label">📝 Description:</span>
        <span class="value">${description}</span>
      </div>
      ` : ''}
    </div>
    
    <p><strong>Please make sure you're ready to join at the scheduled time.</strong></p>
    
    ${organizerName ? `<p><em>Meeting organized by ${organizerName}.</em></p>` : ''}
    
    <div class="footer">
      <p>Best regards,<br>
      <strong>RIA MeetSync Team</strong></p>
      
      <p style="font-size: 12px; margin-top: 20px;">
        This is an automated reminder email from RIA MeetSync.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  return { subject, html, text };
}