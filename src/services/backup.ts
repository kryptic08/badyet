import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Account, BackupPayload, ExpenseItem, Transaction } from '../types/models';
import { exportBackupPayloadDb, importBackupPayloadDb } from './database';

export async function exportJsonBackupFile(): Promise<string> {
  const payload = await exportBackupPayloadDb();
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `badyet-backup-${stamp}.json`;
  const json = JSON.stringify(payload, null, 2);

  if (Platform.OS === 'web') {
    return filename;
  }

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(json);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Save Badyet Backup (.json)',
    });
  }
  return filename;
}

export async function exportCsvSpreadsheetFile(
  transactions: Transaction[],
  accounts: Account[],
  expenses: ExpenseItem[]
): Promise<string> {
  const accMap = new Map(accounts.map((a) => [a.id, a.name]));
  const expMap = new Map(expenses.map((e) => [e.id, e.name]));

  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = 'Date,Type,Category,Wallet,ToWallet,AmountPHP,FeePHP,Tags,Note';
  const rows = transactions.map((tx) =>
    [
      esc(tx.occurredAt.slice(0, 16).replace('T', ' ')),
      esc(tx.type),
      esc(tx.expenseItemId ? expMap.get(tx.expenseItemId) || '' : ''),
      esc(accMap.get(tx.accountId) || tx.accountId),
      esc(tx.toAccountId ? accMap.get(tx.toAccountId) || tx.toAccountId : ''),
      (tx.amountCentavos / 100).toFixed(2),
      (tx.feeCentavos / 100).toFixed(2),
      esc((tx.tags || []).join(' ')),
      esc(tx.note || ''),
    ].join(',')
  );

  const csv = [header, ...rows].join('\n');
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `badyet-activity-${stamp}.csv`;

  if (Platform.OS === 'web') {
    return filename;
  }

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(csv);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Badyet Activity (.csv)',
    });
  }
  return filename;
}

export async function pickAndImportJsonBackup(
  mode: 'replace' | 'merge'
): Promise<{ imported: boolean; count: number; error?: string }> {
  if (Platform.OS === 'web') {
    return { imported: false, count: 0, error: 'Use Android app to pick local files.' };
  }

  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (res.canceled || !res.assets || res.assets.length === 0) {
    return { imported: false, count: 0 };
  }

  try {
    const pickedFile = new File(res.assets[0].uri);
    const raw = await pickedFile.text();
    const parsed = JSON.parse(raw) as BackupPayload;
    if (!parsed || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
      return { imported: false, count: 0, error: 'Not a valid Badyet backup file.' };
    }
    await importBackupPayloadDb(parsed, mode);
    return { imported: true, count: parsed.transactions.length };
  } catch {
    return { imported: false, count: 0, error: 'Could not read or parse backup JSON.' };
  }
}
