import { DatabaseStorage } from './storage';
import { sendEmail, generateMeetingReminderEmail } from './email-service';

export class NotificationService {
  private storage: DatabaseStorage;
  private isRunning: boolean = false;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(storage: DatabaseStorage) {
    this.storage = storage;
  }

  public start(): void {
    if (this.isRunning) {
      console.log('Notification service is already running');
      return;
    }

    this.isRunning = true;
    console.log('Starting notification service for 15-minute reminders...');
    
    // Check for reminders every minute
    this.intervalId = setInterval(() => {
      this.checkAndSendReminders().catch(error => {
        console.error('Error in notification service:', error);
      });
    }, 60000); // 60 seconds

    // Also check immediately when starting
    this.checkAndSendReminders().catch(error => {
      console.error('Error in initial notification check:', error);
    });
  }

  public stop(): void {
    if (!this.isRunning) {
      return;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    console.log('Notification service stopped');
  }

  private async checkAndSendReminders(): Promise<void> {
    try {
      const now = new Date();
      const reminderTime = new Date(now.getTime() + 15 * 60 * 1000); // 15 minutes from now
      
      // Get meetings that need reminders
      const meetingsNeedingReminders = await this.storage.getMeetingsNeedingReminders(reminderTime);
      
      console.log(`Checking for reminders: ${meetingsNeedingReminders.length} meetings need reminders`);

      for (const meeting of meetingsNeedingReminders) {
        try {
          await this.sendMeetingReminder(meeting);
          await this.storage.markReminderSent(meeting.id);
          console.log(`Reminder sent for meeting ${meeting.id} - ${meeting.title}`);
        } catch (error) {
          console.error(`Failed to send reminder for meeting ${meeting.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error checking for reminders:', error);
    }
  }

  private async sendMeetingReminder(meeting: any): Promise<void> {
    if (!meeting.client?.email) {
      console.log(`No email address for meeting ${meeting.id} - skipping reminder`);
      return;
    }

    if (!process.env.SENDGRID_API_KEY) {
      console.warn('SendGrid API key not configured - skipping reminder email');
      return;
    }

    // Get organizer name (you can enhance this by getting user info from database)
    const organizerName = meeting.user ? `${meeting.user.firstName || ''} ${meeting.user.lastName || ''}`.trim() : 'RIA MeetSync Team';

    const emailContent = generateMeetingReminderEmail(
      meeting.client.name,
      meeting.title,
      meeting.date,
      meeting.time,
      meeting.duration || 60,
      meeting.location || 'TBD',
      meeting.description,
      organizerName
    );

    const success = await sendEmail({
      to: meeting.client.email,
      from: 'noreply@riameetsync.com',
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text
    });

    if (success) {
      console.log(`Meeting reminder sent to ${meeting.client.email} for ${meeting.title}`);
    } else {
      throw new Error('Failed to send email');
    }
  }

  public isServiceRunning(): boolean {
    return this.isRunning;
  }

  public async sendTestReminder(meetingId: string): Promise<boolean> {
    try {
      const meeting = await this.storage.getMeeting(meetingId);
      if (!meeting) {
        throw new Error('Meeting not found');
      }

      await this.sendMeetingReminder(meeting);
      return true;
    } catch (error) {
      console.error('Failed to send test reminder:', error);
      return false;
    }
  }
}

// Export singleton instance
let notificationService: NotificationService | null = null;

export function getNotificationService(storage: DatabaseStorage): NotificationService {
  if (!notificationService) {
    notificationService = new NotificationService(storage);
  }
  return notificationService;
}