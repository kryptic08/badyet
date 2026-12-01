import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { DueBill } from '../types/models';
import { formatDueBadge, formatPhp } from '../utils/format';

const CHANNEL_ID = 'badyet-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Badyet Bill & Budget Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 220, 120, 220],
        lightColor: '#0F47B8',
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function syncBillReminders(
  dueBills: DueBill[],
  options: { notificationsEnabled: boolean; dailyReminderEnabled: boolean }
): Promise<number> {
  if (Platform.OS === 'web') return 0;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!options.notificationsEnabled) return 0;

    const granted = await ensureNotificationPermissions();
    if (!granted) return 0;

    let scheduledCount = 0;
    const now = Date.now();
    const unpaid = dueBills
      .filter((b) => !b.isPaid)
      .sort((a, b) => a.dueDateIso.localeCompare(b.dueDateIso));

    for (const bill of unpaid) {
      const [y, m, d] = bill.dueDateIso.split('-').map(Number);
      if (!y || !m || !d) continue;

      // 1. Reminder 1 day before at 9:00 AM
      const dayBefore = new Date(y, m - 1, d - 1, 9, 0, 0);
      if (dayBefore.getTime() > now + 30_000) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Upcoming Bill Tomorrow: ${bill.title}`,
            body: `${formatPhp(bill.amountCentavos)} is due tomorrow. Tap Badyet to choose which wallet to pay from.`,
            data: { billId: bill.id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: dayBefore,
            channelId: CHANNEL_ID,
          },
        });
        scheduledCount++;
      }

      // 2. Morning of due date at 8:00 AM
      const morningOf = new Date(y, m - 1, d, 8, 0, 0);
      if (morningOf.getTime() > now + 30_000) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Bill Due Today: ${bill.title}`,
            body: `${formatPhp(bill.amountCentavos)} due today. Open Badyet to record payment.`,
            data: { billId: bill.id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: morningOf,
            channelId: CHANNEL_ID,
          },
        });
        scheduledCount++;
      }
    }

    // Optional daily evening expense check-in at 8:00 PM
    if (options.dailyReminderEnabled) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Badyet Daily Check-In',
          body: 'Log today’s food, fare, or digital bank transfers in 5 seconds.',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 20,
          minute: 0,
          channelId: CHANNEL_ID,
        },
      });
      scheduledCount++;
    }

    return scheduledCount;
  } catch {
    return 0;
  }
}

export async function sendClosestDueNotificationNow(dueBills: DueBill[]): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const granted = await ensureNotificationPermissions();
  if (!granted) return false;

  const unpaid = dueBills
    .filter((b) => !b.isPaid)
    .sort((a, b) => a.dueDateIso.localeCompare(b.dueDateIso));
  const closest = unpaid[0];

  const title = closest
    ? `Closest Due Bill: ${closest.title}`
    : 'Badyet Reminders Active';
  const body = closest
    ? `${formatPhp(closest.amountCentavos)} · ${formatDueBadge(closest.dueDateIso).label}. Tap to pick which wallet to pay from.`
    : 'All caught up! You will be alerted before your next upcoming bill due date.';

  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: CHANNEL_ID,
    },
  });
  return true;
}
