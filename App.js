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
  StatusBar,
  Modal
} from 'react-native';

export default function App() {
  const [journalEntries, setJournalEntries] = useState([]);
  const [currentEntry, setCurrentEntry] = useState({
    date: '',
    account: '',
    debit: '',
    credit: '',
    description: ''
  });
  const [activeTab, setActiveTab] = useState('journal');
  const [showTutorial, setShowTutorial] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [savedSessions, setSavedSessions] = useState([]);
  const [currentSessionName, setCurrentSessionName] = useState('');
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [errors, setErrors] = useState([]);
  const [showValidation, setShowValidation] = useState(false);

  // Common account suggestions for students
  const commonAccounts = [
    'Cash', 'Accounts Receivable', 'Supplies', 'Equipment', 'Building',
    'Accounts Payable', 'Notes Payable', 'Capital', 'Revenue', 'Expenses',
    'Rent Expense', 'Salary Expense', 'Utilities Expense'
  ];

  // Account types for validation
  const accountTypes = {
    'Assets': ['Cash', 'Accounts Receivable', 'Supplies', 'Equipment', 'Building', 'Inventory'],
    'Liabilities': ['Accounts Payable', 'Notes Payable', 'Wages Payable', 'Interest Payable'],
    'Equity': ['Capital', 'Retained Earnings', 'Drawings', 'Common Stock'],
    'Revenue': ['Service Revenue', 'Sales Revenue', 'Interest Revenue'],
    'Expenses': ['Rent Expense', 'Salary Expense', 'Utilities Expense', 'Depreciation Expense', 'Insurance Expense']
  };

  // Sample transactions for quick start - matching the picture
  const sampleTransactions = [
    { date: 'Aug 1', account: 'Cash', debit: '20000', credit: '', description: 'Owner\'s Investment' },
    { date: 'Aug 1', account: 'Capital', debit: '', credit: '20000', description: 'Owner\'s Investment' },
    { date: 'Aug 1', account: 'Supplies', debit: '5000', credit: '', description: 'Bought Office Supplies' },
    { date: 'Aug 1', account: 'Cash', debit: '', credit: '5000', description: 'Bought Office Supplies' },
    { date: 'Aug 2', account: 'Equipment', debit: '10000', credit: '', description: 'Bought Equipment' },
    { date: 'Aug 2', account: 'Cash', debit: '', credit: '10000', description: 'Bought Equipment' }
  ];

  // Function to group entries by date
  const groupEntriesByDate = (entries) => {
    const grouped = {};
    entries.forEach(entry => {
      if (!grouped[entry.date]) {
        grouped[entry.date] = [];
      }
      grouped[entry.date].push(entry);
    });
    return grouped;
  };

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
      credit: credit,
      description: currentEntry.description || ''
    };

    setJournalEntries([...journalEntries, newEntry]);
    setCurrentEntry({ date: '', account: '', debit: '', credit: '', description: '' });
    
    // Run validation after adding entry
    validateEntries([...journalEntries, newEntry]);
    
    Alert.alert('Success', 'Journal entry added successfully!');
  };

  const loadSampleData = () => {
    Alert.alert(
      'Load Sample Data',
      'This will add sample accounting transactions. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Load', 
          onPress: () => {
            const newEntries = sampleTransactions.map((transaction, index) => ({
              id: Date.now() + index,
              date: transaction.date,
              account: transaction.account,
              debit: parseFloat(transaction.debit) || 0,
              credit: parseFloat(transaction.credit) || 0,
              description: transaction.description
            }));
            setJournalEntries([...journalEntries, ...newEntries]);
            validateEntries([...journalEntries, ...newEntries]);
            Alert.alert('Success', 'Sample data loaded successfully!');
          }
        }
      ]
    );
  };

  const saveSession = () => {
    if (!currentSessionName.trim()) {
      Alert.alert('Error', 'Please enter a session name');
      return;
    }
    
    const session = {
      id: Date.now(),
      name: currentSessionName,
      entries: [...journalEntries], // Create a copy
      date: new Date().toLocaleDateString(),
      totalEntries: journalEntries.length
    };
    
    setSavedSessions(prevSessions => [...prevSessions, session]);
    setCurrentSessionName('');
    setShowExportModal(false);
    Alert.alert('Success', `Session "${session.name}" saved successfully!`);
  };

  const loadSession = (session) => {
    Alert.alert(
      'Load Session',
      `Load "${session.name}"? This will replace current entries.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Load', 
          onPress: () => {
            setJournalEntries([...session.entries]); // Create a copy
            validateEntries(session.entries);
            setShowLoadModal(false);
            Alert.alert('Success', `Session "${session.name}" loaded successfully!`);
          }
        }
      ]
    );
  };

  const deleteSession = (sessionId) => {
    setSavedSessions(savedSessions.filter(session => session.id !== sessionId));
  };

  const validateEntries = (entries = journalEntries) => {
    const newErrors = [];
    const { totalDebits, totalCredits } = calculateTotals();
    
    if (Math.abs(totalDebits - totalCredits) > 0.01) {
      newErrors.push('Debits and credits are not balanced');
    }
    
    // Check for duplicate transactions
    const duplicates = entries.filter((entry, index, arr) => 
      arr.findIndex(e => e.date === entry.date && e.account === entry.account && 
                         e.debit === entry.debit && e.credit === entry.credit) !== index
    );
    
    if (duplicates.length > 0) {
      newErrors.push('Potential duplicate entries detected');
    }
    
    // Check for unusual amounts (very large numbers)
    const unusualAmounts = entries.filter(entry => 
      entry.debit > 1000000 || entry.credit > 1000000
    );
    
    if (unusualAmounts.length > 0) {
      newErrors.push('Warning: Unusually large amounts detected');
    }
    
    setErrors(newErrors);
  };

  const getAccountType = (accountName) => {
    for (const [type, accounts] of Object.entries(accountTypes)) {
      if (accounts.some(account => accountName.toLowerCase().includes(account.toLowerCase()))) {
        return type;
      }
    }
    return 'Unknown';
  };

  const exportToText = () => {
    let exportText = `ACCURABOOKS EXPORT\n`;
    exportText += `Date: ${new Date().toLocaleDateString()}\n`;
    exportText += `Total Entries: ${journalEntries.length}\n\n`;
    
    exportText += `JOURNAL ENTRIES:\n`;
    exportText += `Date\t\tAccount\t\t\tDebit\t\tCredit\t\tDescription\n`;
    exportText += `${'='.repeat(80)}\n`;
    
    // Group entries by date for export
    const groupedEntries = groupEntriesByDate(journalEntries);
    Object.keys(groupedEntries).forEach(date => {
      exportText += `\n${date}:\n`;
      groupedEntries[date].forEach(entry => {
        exportText += `\t${entry.account}\t\t${entry.debit || ''}\t\t${entry.credit || ''}\t\t${entry.description}\n`;
      });
    });
    
    const { totalDebits, totalCredits } = calculateTotals();
    exportText += `${'='.repeat(80)}\n`;
    exportText += `TOTALS:\t\t\t\t${totalDebits.toFixed(2)}\t\t${totalCredits.toFixed(2)}\n\n`;
    
    exportText += `TRIAL BALANCE:\n`;
    const trialBalance = generateTrialBalance();
    trialBalance.forEach(item => {
      exportText += `${item.account}: Debit ${item.debit.toFixed(2)}, Credit ${item.credit.toFixed(2)}\n`;
    });
    
    // In a real app, you'd use a proper export library
    Alert.alert('Export Ready', 'Export text generated! In a real app, this would save to file.');
    console.log(exportText); // For demo purposes
  };

  const deleteEntry = (id) => {
    Alert.alert(
      'Delete Entry',
      'Are you sure you want to delete this journal entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            const newEntries = journalEntries.filter(entry => entry.id !== id);
            setJournalEntries(newEntries);
            validateEntries(newEntries);
          }
        }
      ]
    );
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
        ledger[entry.account] = { debit: 0, credit: 0, entries: [] };
      }
      ledger[entry.account].debit += entry.debit;
      ledger[entry.account].credit += entry.credit;
      ledger[entry.account].entries.push(entry);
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
      `Total Debits: $${totalDebits.toFixed(2)}\nTotal Credits: $${totalCredits.toFixed(2)}\n${isBalanced ? '✅ Entries are balanced!' : '❌ Entries are not balanced!'}\n\n${isBalanced ? 'Great job! Your accounting equation is in balance.' : 'Review your entries - debits must equal credits.'}`,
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
            setCurrentEntry({ date: '', account: '', debit: '', credit: '', description: '' });
          }
        }
      ]
    );
  };

  const getTutorialContent = () => (
    <Modal visible={showTutorial} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={styles.tutorialContainer}>
        <ScrollView style={styles.tutorialContent}>
          <Text style={styles.tutorialTitle}>AccuraBOOKS Tutorial</Text>
          
          <Text style={styles.tutorialSection}>📝 Journal Entries</Text>
          <Text style={styles.tutorialText}>
            Start by recording transactions in the journal. Remember:
            {'\n'}• Every transaction affects at least two accounts
            {'\n'}• Debits must equal credits
            {'\n'}• Use proper account names (Cash, Supplies, Capital, etc.)
            {'\n'}• Add descriptions to explain the transaction purpose
            {'\n'}• Entries with the same date are grouped together
          </Text>
          
          <Text style={styles.tutorialSection}>📊 General Ledger</Text>
          <Text style={styles.tutorialText}>
            The ledger shows the running balance for each account. It automatically 
            calculates totals from your journal entries and groups transactions by account.
          </Text>
          
          <Text style={styles.tutorialSection}>⚖️ Trial Balance</Text>
          <Text style={styles.tutorialText}>
            The trial balance verifies that your books are balanced. Total debits 
            should equal total credits. If not, review your entries for errors.
          </Text>

          <Text style={styles.tutorialSection}>🔍 Account Types</Text>
          <Text style={styles.tutorialText}>
            • Assets (Cash, Supplies): Increase with debits
            {'\n'}• Liabilities (Accounts Payable): Increase with credits
            {'\n'}• Equity (Capital): Increase with credits
            {'\n'}• Revenue: Increase with credits
            {'\n'}• Expenses: Increase with debits
          </Text>
          
          <Text style={styles.tutorialSection}>💡 Tips for Success</Text>
          <Text style={styles.tutorialText}>
            • Use the "Check Balance" feature frequently
            {'\n'}• Load sample data to practice with examples
            {'\n'}• Save your work sessions for later review
            {'\n'}• Watch for validation warnings
            {'\n'}• Double-check account names for consistency
          </Text>
        </ScrollView>
        
        <TouchableOpacity 
          style={styles.closeTutorialButton} 
          onPress={() => setShowTutorial(false)}
        >
          <Text style={styles.buttonText}>Got It!</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </Modal>
  );

  const getExportModal = () => (
    <Modal visible={showExportModal} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Save Session</Text>
          
          <TextInput
            style={styles.modalInput}
            placeholder="Enter session name (e.g., Chapter 3 Practice)"
            value={currentSessionName}
            onChangeText={setCurrentSessionName}
          />
          
          <View style={styles.modalButtons}>
            <TouchableOpacity 
              style={[styles.modalButton, styles.cancelButton]} 
              onPress={() => {
                setShowExportModal(false);
                setCurrentSessionName('');
              }}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.modalButton, styles.saveButton]} 
              onPress={saveSession}
            >
              <Text style={[styles.modalButtonText, {color: 'white'}]}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const getLoadModal = () => (
    <Modal visible={showLoadModal} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, {height: '70%'}]}>
          <Text style={styles.modalTitle}>Load Saved Session</Text>
          
          <ScrollView style={styles.sessionList}>
            {savedSessions.length === 0 ? (
              <Text style={styles.emptySessionsText}>No saved sessions yet</Text>
            ) : (
              savedSessions.map(session => (
                <View key={session.id} style={styles.sessionItem}>
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionName}>{session.name}</Text>
                    <Text style={styles.sessionDetails}>
                      {session.date} • {session.totalEntries} entries
                    </Text>
                  </View>
                  <View style={styles.sessionButtons}>
                    <TouchableOpacity 
                      style={styles.loadSessionButton}
                      onPress={() => loadSession(session)}
                    >
                      <Text style={styles.loadSessionText}>Load</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.deleteSessionButton}
                      onPress={() => deleteSession(session.id)}
                    >
                      <Text style={styles.deleteSessionText}>×</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
          
          <TouchableOpacity 
            style={[styles.modalButton, styles.cancelButton]} 
            onPress={() => setShowLoadModal(false)}
          >
            <Text style={styles.modalButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const getValidationPanel = () => {
    if (errors.length === 0) return null;
    
    return (
      <View style={styles.validationPanel}>
        <View style={styles.validationHeader}>
          <Text style={styles.validationTitle}>⚠️ Validation Warnings</Text>
          <TouchableOpacity onPress={() => setShowValidation(!showValidation)}>
            <Text style={styles.toggleValidation}>{showValidation ? '▼' : '▶'}</Text>
          </TouchableOpacity>
        </View>
        
        {showValidation && (
          <View style={styles.validationContent}>
            {errors.map((error, index) => (
              <Text key={index} style={styles.validationError}>• {error}</Text>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderJournalTab = () => {
    const groupedEntries = groupEntriesByDate(journalEntries);
    
    return (
      <ScrollView style={styles.tabContent}>
        {getValidationPanel()}
        
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Add Journal Entry</Text>
          <View style={styles.headerButtons}>
            <TouchableOpacity 
              style={styles.helpButton}
              onPress={() => setShowTutorial(true)}
            >
              <Text style={styles.helpText}>?</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.helpButton, styles.sampleButton]}
              onPress={loadSampleData}
            >
              <Text style={styles.helpText}>📋</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Date</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Aug 1"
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
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsContainer}>
            {commonAccounts.map((account) => (
              <TouchableOpacity
                key={account}
                style={styles.suggestionChip}
                onPress={() => setCurrentEntry({...currentEntry, account: account})}
              >
                <Text style={styles.suggestionText}>{account}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {currentEntry.account && (
            <Text style={styles.accountTypeHint}>
              Type: {getAccountType(currentEntry.account)}
            </Text>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Description (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Brief description of the transaction"
            value={currentEntry.description}
            onChangeText={(text) => setCurrentEntry({...currentEntry, description: text})}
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
              onChangeText={(text) => setCurrentEntry({...currentEntry, debit: text, credit: text ? '' : currentEntry.credit})}
            />
          </View>

          <View style={styles.halfInputContainer}>
            <Text style={styles.label}>Credit</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              keyboardType="numeric"
              value={currentEntry.credit}
              onChangeText={(text) => setCurrentEntry({...currentEntry, credit: text, debit: text ? '' : currentEntry.debit})}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.addButton} onPress={addJournalEntry}>
          <Text style={styles.buttonText}>Add Entry</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Journal Entries</Text>
        
        {/* Grouped Journal Entries Display */}
        {Object.keys(groupedEntries).length === 0 ? (
          <Text style={styles.emptyMessage}>No entries yet. Add your first journal entry above.</Text>
        ) : (
          Object.keys(groupedEntries).map(date => (
            <View key={date} style={styles.dateGroup}>
              <View style={styles.dateHeader}>
                <Text style={styles.dateTitle}>{date}</Text>
                <View style={styles.dateSummary}>
                  {(() => {
                    const dateEntries = groupedEntries[date];
                    const dateDebits = dateEntries.reduce((sum, entry) => sum + entry.debit, 0);
                    const dateCredits = dateEntries.reduce((sum, entry) => sum + entry.credit, 0);
                    return (
                      <>
                        <Text style={styles.dateSummaryText}>DR: ${dateDebits.toFixed(2)}</Text>
                        <Text style={styles.dateSummaryText}>CR: ${dateCredits.toFixed(2)}</Text>
                      </>
                    );
                  })()}
                </View>
              </View>
              
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={styles.headerCell}>Account</Text>
                  <Text style={styles.headerCell}>Debit</Text>
                  <Text style={styles.headerCell}>Credit</Text>
                  <Text style={styles.headerCell}>Action</Text>
                </View>
                
                {groupedEntries[date].map((entry, index) => (
                  <View key={entry.id} style={styles.tableRow}>
                    <View style={styles.cellWithDescription}>
                      <Text style={styles.cell}>{entry.account}</Text>
                      {entry.description ? (
                        <Text style={styles.descriptionText}>{entry.description}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.cell}>{entry.debit > 0 ? entry.debit.toFixed(2) : ''}</Text>
                    <Text style={styles.cell}>{entry.credit > 0 ? entry.credit.toFixed(2) : ''}</Text>
                    <TouchableOpacity 
                      style={styles.deleteButton}
                      onPress={() => deleteEntry(entry.id)}
                    >
                      <Text style={styles.deleteButtonText}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          ))
        )}
        
        {/* Overall Totals */}
        {journalEntries.length > 0 && (
          <View style={styles.overallTotals}>
            <Text style={styles.totalsTitle}>Overall Totals</Text>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>Total Debits:</Text>
              <Text style={styles.totalsValue}>${calculateTotals().totalDebits.toFixed(2)}</Text>
            </View>
            <View style={styles.totalsRow}>
              <Text style={styles.totalsLabel}>Total Credits:</Text>
              <Text style={styles.totalsValue}>${calculateTotals().totalCredits.toFixed(2)}</Text>
            </View>
            <View style={styles.totalsRow}>
              <Text style={[styles.totalsLabel, styles.balanceLabel]}>
                {Math.abs(calculateTotals().totalDebits - calculateTotals().totalCredits) < 0.01 ? 'Balanced ✅' : 'Out of Balance ❌'}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.balanceButton} onPress={checkBalance}>
            <Text style={styles.buttonText}>Check Balance</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.clearButton} onPress={clearAllEntries}>
            <Text style={styles.buttonText}>Clear All</Text>
          </TouchableOpacity>
        </View>
        
        {/* Footer with Save/Load functionality */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.footerButton} onPress={() => setShowExportModal(true)}>
            <Text style={styles.footerButtonText}>Save Session</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.footerButton} onPress={() => setShowLoadModal(true)}>
            <Text style={styles.footerButtonText}>Load Session</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.footerButton} onPress={exportToText}>
            <Text style={styles.footerButtonText}>Export to Text</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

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
    const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;
    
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
        
        <View style={[styles.balanceStatus, { backgroundColor: isBalanced ? '#E8F5E8' : '#FFEBEE' }]}>
          <Text style={[styles.statusText, { 
            color: isBalanced ? '#4CAF50' : '#F44336' 
          }]}>
            {isBalanced ? '✅ Trial Balance is Balanced' : '❌ Trial Balance is NOT Balanced'}
          </Text>
          {!isBalanced && (
            <Text style={styles.balanceHint}>
              Difference: ${Math.abs(totalDebits - totalCredits).toFixed(2)}
            </Text>
          )}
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
      
      {getTutorialContent()}
      {getExportModal()}
      {getLoadModal()}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  helpButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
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
  suggestionsContainer: {
    marginTop: 8,
  },
  suggestionChip: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  suggestionText: {
    color: '#2196F3',
    fontSize: 14,
    fontWeight: '500',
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
  
  // New styles for date grouping
  dateGroup: {
    marginBottom: 20,
    backgroundColor: 'white',
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 2,
  },
  dateHeader: {
    backgroundColor: '#f8f9fa',
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  dateTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  dateSummary: {
    flexDirection: 'row',
    gap: 16,
  },
  dateSummaryText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  
  // Updated table styles
  table: {
    backgroundColor: 'white',
    overflow: 'hidden',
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
    alignItems: 'center',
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
  cellWithDescription: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  descriptionText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 2,
    textAlign: 'center',
  },
  totalCell: {
    fontWeight: 'bold',
    color: '#2196F3',
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F44336',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 4,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  
  // Overall totals styles
  overallTotals: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginVertical: 16,
    elevation: 2,
  },
  totalsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  totalsLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  totalsValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: 'bold',
  },
  balanceLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  
  // Existing styles continue...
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
    padding: 16,
    borderRadius: 8,
    elevation: 1,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  balanceHint: {
    fontSize: 14,
    color: '#F44336',
    marginTop: 4,
    fontStyle: 'italic',
  },
  emptyMessage: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 40,
    fontStyle: 'italic',
  },
  tutorialContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  tutorialContent: {
    flex: 1,
    padding: 20,
  },
  tutorialTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
    textAlign: 'center',
    marginBottom: 20,
  },
  tutorialSection: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 8,
  },
  tutorialText: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
    marginBottom: 12,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  sampleButton: {
    backgroundColor: '#FF9800',
  },
  accountTypeHint: {
    fontSize: 12,
    color: '#2196F3',
    marginTop: 4,
    fontStyle: 'italic',
  },
  validationPanel: {
    backgroundColor: '#FFF3CD',
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
    padding: 12,
    marginBottom: 16,
    borderRadius: 4,
  },
  validationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  validationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#856404',
  },
  toggleValidation: {
    fontSize: 16,
    color: '#856404',
    fontWeight: 'bold',
  },
  validationContent: {
    marginTop: 8,
  },
  validationError: {
    fontSize: 12,
    color: '#856404',
    marginBottom: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  loadButton: {
    backgroundColor: '#2196F3',
  },
  exportButton: {
    backgroundColor: '#FF9800',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  sessionList: {
    flex: 1,
    marginBottom: 20,
  },
  sessionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  sessionDetails: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  sessionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  loadSessionButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  loadSessionText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  deleteSessionButton: {
    backgroundColor: '#F44336',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 4,
  },
  deleteSessionText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  emptySessionsText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 40,
    fontStyle: 'italic',
  },
  closeTutorialButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 16,
    margin: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  footer: {
    backgroundColor: 'white',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    borderRadius: 8,
    elevation: 2,
  },
  footerButton: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  footerButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
  },
});