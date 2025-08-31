import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Alert,
  SafeAreaView,
  StatusBar
} from 'react-native';

export default function App() {
  const [journalEntries, setJournalEntries] = useState([]);
  const [currentEntry, setCurrentEntry] = useState({
    date: '',
    account: '',
    debit: '',
    credit: ''
  });
  const [activeTab, setActiveTab] = useState('journal');

  const addJournalEntry = () => {
    if (!currentEntry.date || !currentEntry.account) {
      Alert.alert('Error', 'Please fill in date and account fields');
      return;
    }

    const debit = parseFloat(currentEntry.debit) || 0;
    const credit = parseFloat(currentEntry.credit) || 0;

    if (debit === 0 && credit === 0) {
      Alert.alert('Error', 'Please enter either a debit or credit amount');
      return;
    }

    if (debit > 0 && credit > 0) {
      Alert.alert('Error', 'Enter amount in either debit OR credit, not both');
      return;
    }

    const newEntry = {
      id: Date.now(),
      date: currentEntry.date,
      account: currentEntry.account,
      debit: debit,
      credit: credit
    };

    setJournalEntries([...journalEntries, newEntry]);
    setCurrentEntry({ date: '', account: '', debit: '', credit: '' });
    Alert.alert('Success', 'Journal entry added successfully!');
  };

  const calculateTotals = () => {
    const totalDebits = journalEntries.reduce((sum, entry) => sum + entry.debit, 0);
    const totalCredits = journalEntries.reduce((sum, entry) => sum + entry.credit, 0);
    return { totalDebits, totalCredits };
  };

  const generateLedger = () => {
    const ledger = {};
    
    journalEntries.forEach(entry => {
      if (!ledger[entry.account]) {
        ledger[entry.account] = { debit: 0, credit: 0 };
      }
      ledger[entry.account].debit += entry.debit;
      ledger[entry.account].credit += entry.credit;
    });

    return ledger;
  };

  const generateTrialBalance = () => {
    const ledger = generateLedger();
    const trialBalance = [];

    Object.keys(ledger).forEach(account => {
      const accountData = ledger[account];
      const balance = accountData.debit - accountData.credit;
      
      trialBalance.push({
        account,
        debit: balance > 0 ? balance : 0,
        credit: balance < 0 ? Math.abs(balance) : 0
      });
    });

    return trialBalance;
  };

  const checkBalance = () => {
    const { totalDebits, totalCredits } = calculateTotals();
    const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;
    
    Alert.alert(
      'Balance Check',
      `Total Debits: $${totalDebits.toFixed(2)}\nTotal Credits: $${totalCredits.toFixed(2)}\n${isBalanced ? '✅ Entries are balanced!' : '❌ Entries are not balanced!'}`,
      [{ text: 'OK' }]
    );
  };

  const clearAllEntries = () => {
    Alert.alert(
      'Clear All Entries',
      'Are you sure you want to clear all journal entries?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear', 
          style: 'destructive',
          onPress: () => {
            setJournalEntries([]);
            setCurrentEntry({ date: '', account: '', debit: '', credit: '' });
          }
        }
      ]
    );
  };

  const renderJournalTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Add Journal Entry</Text>
      
      <View style={styles.inputContainer}>
        <Text style={styles.label}>Date</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., August 1, 2025"
          value={currentEntry.date}
          onChangeText={(text) => setCurrentEntry({...currentEntry, date: text})}
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Account</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Cash, Capital, Supplies"
          value={currentEntry.account}
          onChangeText={(text) => setCurrentEntry({...currentEntry, account: text})}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.halfInputContainer}>
          <Text style={styles.label}>Debit</Text>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            keyboardType="numeric"
            value={currentEntry.debit}
            onChangeText={(text) => setCurrentEntry({...currentEntry, debit: text})}
          />
        </View>

        <View style={styles.halfInputContainer}>
          <Text style={styles.label}>Credit</Text>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            keyboardType="numeric"
            value={currentEntry.credit}
            onChangeText={(text) => setCurrentEntry({...currentEntry, credit: text})}
          />
        </View>
      </View>

      <TouchableOpacity style={styles.addButton} onPress={addJournalEntry}>
        <Text style={styles.buttonText}>Add Entry</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Journal Entries</Text>
      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={styles.headerCell}>Date</Text>
          <Text style={styles.headerCell}>Account</Text>
          <Text style={styles.headerCell}>Debit</Text>
          <Text style={styles.headerCell}>Credit</Text>
        </View>
        
        {journalEntries.map((entry) => (
          <View key={entry.id} style={styles.tableRow}>
            <Text style={styles.cell}>{entry.date}</Text>
            <Text style={styles.cell}>{entry.account}</Text>
            <Text style={styles.cell}>{entry.debit > 0 ? entry.debit.toFixed(2) : ''}</Text>
            <Text style={styles.cell}>{entry.credit > 0 ? entry.credit.toFixed(2) : ''}</Text>
          </View>
        ))}
        
        {journalEntries.length > 0 && (
          <View style={[styles.tableRow, styles.totalRow]}>
            <Text style={[styles.cell, styles.totalCell]}>TOTALS</Text>
            <Text style={styles.cell}></Text>
            <Text style={[styles.cell, styles.totalCell]}>
              {calculateTotals().totalDebits.toFixed(2)}
            </Text>
            <Text style={[styles.cell, styles.totalCell]}>
              {calculateTotals().totalCredits.toFixed(2)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.balanceButton} onPress={checkBalance}>
          <Text style={styles.buttonText}>Check Balance</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.clearButton} onPress={clearAllEntries}>
          <Text style={styles.buttonText}>Clear All</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderLedgerTab = () => {
    const ledger = generateLedger();
    
    return (
      <ScrollView style={styles.tabContent}>
        <Text style={styles.sectionTitle}>General Ledger</Text>
        
        {Object.keys(ledger).map((account) => (
          <View key={account} style={styles.ledgerAccount}>
            <Text style={styles.accountName}>{account}</Text>
            <View style={styles.ledgerRow}>
              <View style={styles.ledgerColumn}>
                <Text style={styles.ledgerHeader}>Debit</Text>
                <Text style={styles.ledgerAmount}>
                  {ledger[account].debit > 0 ? ledger[account].debit.toFixed(2) : '0.00'}
                </Text>
              </View>
              <View style={styles.ledgerColumn}>
                <Text style={styles.ledgerHeader}>Credit</Text>
                <Text style={styles.ledgerAmount}>
                  {ledger[account].credit > 0 ? ledger[account].credit.toFixed(2) : '0.00'}
                </Text>
              </View>
            </View>
            <View style={styles.ledgerBalance}>
              <Text style={styles.balanceText}>
                Balance: {(ledger[account].debit - ledger[account].credit).toFixed(2)}
              </Text>
            </View>
          </View>
        ))}
        
        {Object.keys(ledger).length === 0 && (
          <Text style={styles.emptyMessage}>No entries to display. Add journal entries first.</Text>
        )}
      </ScrollView>
    );
  };

  const renderTrialBalanceTab = () => {
    const trialBalance = generateTrialBalance();
    const totalDebits = trialBalance.reduce((sum, item) => sum + item.debit, 0);
    const totalCredits = trialBalance.reduce((sum, item) => sum + item.credit, 0);
    
    return (
      <ScrollView style={styles.tabContent}>
        <Text style={styles.sectionTitle}>Trial Balance</Text>
        
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.headerCell}>Account Name</Text>
            <Text style={styles.headerCell}>Debit</Text>
            <Text style={styles.headerCell}>Credit</Text>
          </View>
          
          {trialBalance.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={styles.cell}>{item.account}</Text>
              <Text style={styles.cell}>
                {item.debit > 0 ? item.debit.toFixed(2) : ''}
              </Text>
              <Text style={styles.cell}>
                {item.credit > 0 ? item.credit.toFixed(2) : ''}
              </Text>
            </View>
          ))}
          
          <View style={[styles.tableRow, styles.totalRow]}>
            <Text style={[styles.cell, styles.totalCell]}>TOTALS</Text>
            <Text style={[styles.cell, styles.totalCell]}>{totalDebits.toFixed(2)}</Text>
            <Text style={[styles.cell, styles.totalCell]}>{totalCredits.toFixed(2)}</Text>
          </View>
        </View>
        
        <View style={styles.balanceStatus}>
          <Text style={[styles.statusText, { 
            color: Math.abs(totalDebits - totalCredits) < 0.01 ? '#4CAF50' : '#F44336' 
          }]}>
            {Math.abs(totalDebits - totalCredits) < 0.01 ? '✅ Trial Balance is Balanced' : '❌ Trial Balance is NOT Balanced'}
          </Text>
        </View>
        
        {trialBalance.length === 0 && (
          <Text style={styles.emptyMessage}>No entries to display. Add journal entries first.</Text>
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AccuraBOOKS</Text>
        <Text style={styles.headerSubtitle}>Automated Accounting Education</Text>
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'journal' && styles.activeTab]}
          onPress={() => setActiveTab('journal')}
        >
          <Text style={[styles.tabText, activeTab === 'journal' && styles.activeTabText]}>
            Journal
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'ledger' && styles.activeTab]}
          onPress={() => setActiveTab('ledger')}
        >
          <Text style={[styles.tabText, activeTab === 'ledger' && styles.activeTabText]}>
            Ledger
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'trial' && styles.activeTab]}
          onPress={() => setActiveTab('trial')}
        >
          <Text style={[styles.tabText, activeTab === 'trial' && styles.activeTabText]}>
            Trial Balance
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'journal' && renderJournalTab()}
      {activeTab === 'ledger' && renderLedgerTab()}
      {activeTab === 'trial' && renderTrialBalanceTab()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2196F3',
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'white',
    opacity: 0.9,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    elevation: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#2196F3',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#2196F3',
    fontWeight: 'bold',
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  inputContainer: {
    marginBottom: 16,
  },
  halfInputContainer: {
    flex: 1,
    marginHorizontal: 8,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: 'white',
  },
  addButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 24,
  },
  balanceButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  clearButton: {
    backgroundColor: '#F44336',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    flex: 1,
    marginLeft: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 16,
  },
  table: {
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 1,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  totalRow: {
    backgroundColor: '#f9f9f9',
  },
  headerCell: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cell: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    fontSize: 14,
    textAlign: 'center',
  },
  totalCell: {
    fontWeight: 'bold',
    color: '#2196F3',
  },
  ledgerAccount: {
    backgroundColor: 'white',
    marginBottom: 16,
    borderRadius: 8,
    padding: 16,
    elevation: 1,
  },
  accountName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
    textAlign: 'center',
  },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  ledgerColumn: {
    alignItems: 'center',
    flex: 1,
  },
  ledgerHeader: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 8,
  },
  ledgerAmount: {
    fontSize: 16,
    color: '#333',
  },
  ledgerBalance: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'center',
  },
  balanceText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  balanceStatus: {
    alignItems: 'center',
    marginTop: 16,
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    elevation: 1,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyMessage: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 40,
    fontStyle: 'italic',
  },
});