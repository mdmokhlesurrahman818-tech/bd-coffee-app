import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// BD Coffee Mobile App - Phase 2
// Features:
// 1. Farmer ID / Member ID
// 2. Farmer basic profile
// 3. Purchase history
// 4. Payment history
// 5. Due payment tracking
// 6. Farmer-wise report screen
// 7. Local data save with AsyncStorage
//
// Use this file as App.js / App.tsx in an Expo blank project.
// Required package:
// npm install @react-native-async-storage/async-storage

const STORAGE_KEY = "BD_COFFEE_PHASE_2_DATA";

const currency = (value: number) => {
  if (!Number.isFinite(value)) return "0";
  return value.toLocaleString("en-BD", { maximumFractionDigits: 0 });
};

type Farmer = {
  id: string;
  memberId: string;
  name: string;
  mobile: string;
  nid: string;
  address: string;
  landSize: string;
  leaseAgreementNo: string;
};

type Purchase = {
  id: string;
  farmerId: string;
  date: string;
  kg: string;
  rate: string;
};

type Payment = {
  id: string;
  farmerId: string;
  date: string;
  amount: string;
  note: string;
};

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedFarmerId, setSelectedFarmerId] = useState("1");
  const [loaded, setLoaded] = useState(false);

  const [settings, setSettings] = useState({
    salePercent: "65",
    avgSalePrice: "3000",
    avgExpensePerKg: "500",
    profitSharePercent: "20",
  });

  const [farmers, setFarmers] = useState<Farmer[]>(
    Array.from({ length: 15 }, (_, i) => ({
      id: String(i + 1),
      memberId: `BDC-F-${String(i + 1).padStart(4, "0")}`,
      name: `Farmer ${i + 1}`,
      mobile: "",
      nid: "",
      address: "",
      landSize: "1",
      leaseAgreementNo: `LEASE-${String(i + 1).padStart(4, "0")}`,
    }))
  );

  const [purchases, setPurchases] = useState<Purchase[]>(
    Array.from({ length: 15 }, (_, i) => ({
      id: `p-${i + 1}`,
      farmerId: String(i + 1),
      date: new Date().toISOString().slice(0, 10),
      kg: "120",
      rate: "800",
    }))
  );

  const [payments, setPayments] = useState<Payment[]>([]);

  const selectedFarmer = farmers.find((f) => f.id === selectedFarmerId) || farmers[0];

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (loaded) saveData();
  }, [farmers, purchases, payments, settings, loaded]);

  const loadData = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data.farmers) setFarmers(data.farmers);
        if (data.purchases) setPurchases(data.purchases);
        if (data.payments) setPayments(data.payments);
        if (data.settings) setSettings(data.settings);
        if (data.farmers?.[0]?.id) setSelectedFarmerId(data.farmers[0].id);
      }
    } catch (error) {
      Alert.alert("Data Load Error", "Saved data load করা যায়নি।");
    } finally {
      setLoaded(true);
    }
  };

  const saveData = async () => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ farmers, purchases, payments, settings })
      );
    } catch (error) {
      Alert.alert("Data Save Error", "Data save করা যায়নি।");
    }
  };

  const farmerSummary = useMemo(() => {
    const salePercent = Number(settings.salePercent) / 100 || 0;
    const avgSalePrice = Number(settings.avgSalePrice) || 0;
    const avgExpensePerKg = Number(settings.avgExpensePerKg) || 0;
    const profitSharePercent = Number(settings.profitSharePercent) / 100 || 0;

    return farmers.map((farmer) => {
      const farmerPurchases = purchases.filter((p) => p.farmerId === farmer.id);
      const farmerPayments = payments.filter((p) => p.farmerId === farmer.id);

      const totalKg = farmerPurchases.reduce((sum, p) => sum + (Number(p.kg) || 0), 0);
      const purchaseCost = farmerPurchases.reduce(
        (sum, p) => sum + (Number(p.kg) || 0) * (Number(p.rate) || 0),
        0
      );
      const soldKg = totalKg * salePercent;
      const salesRevenue = soldKg * avgSalePrice;
      const expense = soldKg * avgExpensePerKg;
      const netProfit = salesRevenue - purchaseCost - expense;
      const profitShare = Math.max(netProfit, 0) * profitSharePercent;
      const payable = purchaseCost + profitShare;
      const paid = farmerPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const due = payable - paid;

      return {
        farmer,
        totalKg,
        purchaseCost,
        soldKg,
        salesRevenue,
        expense,
        netProfit,
        profitShare,
        payable,
        paid,
        due,
      };
    });
  }, [farmers, purchases, payments, settings]);

  const companySummary = useMemo(() => {
    const totalKg = farmerSummary.reduce((sum, row) => sum + row.totalKg, 0);
    const purchaseCost = farmerSummary.reduce((sum, row) => sum + row.purchaseCost, 0);
    const salesRevenue = farmerSummary.reduce((sum, row) => sum + row.salesRevenue, 0);
    const expense = farmerSummary.reduce((sum, row) => sum + row.expense, 0);
    const netProfit = farmerSummary.reduce((sum, row) => sum + row.netProfit, 0);
    const profitShare = farmerSummary.reduce((sum, row) => sum + row.profitShare, 0);
    const totalPaid = farmerSummary.reduce((sum, row) => sum + row.paid, 0);
    const totalDue = farmerSummary.reduce((sum, row) => sum + row.due, 0);
    const companyProfitAfterShare = netProfit - profitShare;
    return { totalKg, purchaseCost, salesRevenue, expense, netProfit, profitShare, totalPaid, totalDue, companyProfitAfterShare };
  }, [farmerSummary]);

  const updateFarmer = (id: string, field: keyof Farmer, value: string) => {
    setFarmers((prev) => prev.map((f) => (f.id === id ? { ...f, [field]: value } : f)));
  };

  const updateSetting = (field: keyof typeof settings, value: string) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const addFarmer = () => {
    const newId = String(Date.now());
    const count = farmers.length + 1;
    setFarmers((prev) => [
      ...prev,
      {
        id: newId,
        memberId: `BDC-F-${String(count).padStart(4, "0")}`,
        name: `Farmer ${count}`,
        mobile: "",
        nid: "",
        address: "",
        landSize: "1",
        leaseAgreementNo: `LEASE-${String(count).padStart(4, "0")}`,
      },
    ]);
    setSelectedFarmerId(newId);
  };

  const addPurchase = () => {
    setPurchases((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        farmerId: selectedFarmerId,
        date: new Date().toISOString().slice(0, 10),
        kg: "0",
        rate: "800",
      },
    ]);
  };

  const updatePurchase = (id: string, field: keyof Purchase, value: string) => {
    setPurchases((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const deletePurchase = (id: string) => {
    setPurchases((prev) => prev.filter((p) => p.id !== id));
  };

  const addPayment = () => {
    setPayments((prev) => [
      ...prev,
      {
        id: `pay-${Date.now()}`,
        farmerId: selectedFarmerId,
        date: new Date().toISOString().slice(0, 10),
        amount: "0",
        note: "Payment",
      },
    ]);
  };

  const updatePayment = (id: string, field: keyof Payment, value: string) => {
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const deletePayment = (id: string) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
  };

  const resetDemoData = () => {
    Alert.alert("Reset Data", "Demo data আবার set করতে চান?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem(STORAGE_KEY);
          setLoaded(false);
          setFarmers(
            Array.from({ length: 15 }, (_, i) => ({
              id: String(i + 1),
              memberId: `BDC-F-${String(i + 1).padStart(4, "0")}`,
              name: `Farmer ${i + 1}`,
              mobile: "",
              nid: "",
              address: "",
              landSize: "1",
              leaseAgreementNo: `LEASE-${String(i + 1).padStart(4, "0")}`,
            }))
          );
          setPurchases(
            Array.from({ length: 15 }, (_, i) => ({
              id: `p-${i + 1}`,
              farmerId: String(i + 1),
              date: new Date().toISOString().slice(0, 10),
              kg: "120",
              rate: "800",
            }))
          );
          setPayments([]);
          setSelectedFarmerId("1");
          setLoaded(true);
        },
      },
    ]);
  };

  const renderTabs = () => (
  <View style={styles.tabBar}>
    {[
      ["dashboard", "Dashboard"],
      ["farmers", "Farmers"],
      ["purchase", "Purchase"],
      ["payments", "Payments"],
      ["reports", "Reports"],
      ["settings", "Settings"],
    ].map(([key, label]) => (
      <TouchableOpacity
        key={key}
        style={[styles.tab, activeTab === key && styles.activeTab]}
        onPress={() => setActiveTab(key)}
      >
        <Text style={[styles.tabText, activeTab === key && styles.activeTabText]}>
          {label}
        </Text>
      </TouchableOpacity>
    ))}
  </View>
);

  const FarmerSelector = () => (
    <View style={styles.card}>
      <Text style={styles.label}>Farmer Select করুন</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {farmers.map((farmer) => (
          <TouchableOpacity
            key={farmer.id}
            style={[styles.farmerChip, selectedFarmerId === farmer.id && styles.activeFarmerChip]}
            onPress={() => setSelectedFarmerId(farmer.id)}
          >
            <Text style={[styles.chipText, selectedFarmerId === farmer.id && styles.activeChipText]}>
              {farmer.memberId}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderDashboard = () => (
    <View>
      <Text style={styles.pageTitle}>BD Coffee Dashboard</Text>
      <View style={styles.grid}>
        <Metric title="Total Farmers" value={String(farmers.length)} />
        <Metric title="Total Coffee Kg" value={currency(companySummary.totalKg)} />
        <Metric title="Purchase Cost" value={`৳ ${currency(companySummary.purchaseCost)}`} />
        <Metric title="Sales Revenue" value={`৳ ${currency(companySummary.salesRevenue)}`} />
        <Metric title="Total Expense" value={`৳ ${currency(companySummary.expense)}`} />
        <Metric title="Net Profit" value={`৳ ${currency(companySummary.netProfit)}`} />
        <Metric title="Farmer Profit Share" value={`৳ ${currency(companySummary.profitShare)}`} />
        <Metric title="Company Profit" value={`৳ ${currency(companySummary.companyProfitAfterShare)}`} />
        <Metric title="Paid" value={`৳ ${currency(companySummary.totalPaid)}`} />
        <Metric title="Due" value={`৳ ${currency(companySummary.totalDue)}`} />
      </View>

      <Text style={styles.sectionTitle}>Farmer-wise Due Summary</Text>
      {farmerSummary.map((row) => (
        <View key={row.farmer.id} style={styles.rowCard}>
          <Text style={styles.bold}>{row.farmer.memberId} - {row.farmer.name}</Text>
          <Text>Payable: ৳ {currency(row.payable)} | Paid: ৳ {currency(row.paid)}</Text>
          <Text style={row.due > 0 ? styles.dueText : styles.paidText}>Due: ৳ {currency(row.due)}</Text>
        </View>
      ))}
    </View>
  );

  const renderFarmers = () => (
    <View>
      <Text style={styles.pageTitle}>Farmer Profile</Text>
      <FarmerSelector />
      <View style={styles.card}>
        <Input label="Member ID" value={selectedFarmer.memberId} onChangeText={(v) => updateFarmer(selectedFarmer.id, "memberId", v)} />
        <Input label="Farmer Name" value={selectedFarmer.name} onChangeText={(v) => updateFarmer(selectedFarmer.id, "name", v)} />
        <Input label="Mobile Number" value={selectedFarmer.mobile} onChangeText={(v) => updateFarmer(selectedFarmer.id, "mobile", v)} keyboardType="phone-pad" />
        <Input label="NID Number" value={selectedFarmer.nid} onChangeText={(v) => updateFarmer(selectedFarmer.id, "nid", v)} keyboardType="number-pad" />
        <Input label="Address" value={selectedFarmer.address} onChangeText={(v) => updateFarmer(selectedFarmer.id, "address", v)} />
        <Input label="Land Size (Acre)" value={selectedFarmer.landSize} onChangeText={(v) => updateFarmer(selectedFarmer.id, "landSize", v)} keyboardType="decimal-pad" />
        <Input label="Lease Agreement No" value={selectedFarmer.leaseAgreementNo} onChangeText={(v) => updateFarmer(selectedFarmer.id, "leaseAgreementNo", v)} />
      </View>
      <TouchableOpacity style={styles.primaryButton} onPress={addFarmer}>
        <Text style={styles.buttonText}>+ নতুন Farmer যোগ করুন</Text>
      </TouchableOpacity>
    </View>
  );

  const renderPurchase = () => {
    const farmerPurchases = purchases.filter((p) => p.farmerId === selectedFarmerId);
    return (
      <View>
        <Text style={styles.pageTitle}>Coffee Purchase History</Text>
        <FarmerSelector />
        <TouchableOpacity style={styles.primaryButton} onPress={addPurchase}>
          <Text style={styles.buttonText}>+ Purchase Entry</Text>
        </TouchableOpacity>
        {farmerPurchases.map((p) => (
          <View key={p.id} style={styles.card}>
            <Input label="Date" value={p.date} onChangeText={(v) => updatePurchase(p.id, "date", v)} />
            <Input label="Coffee Kg" value={p.kg} onChangeText={(v) => updatePurchase(p.id, "kg", v)} keyboardType="decimal-pad" />
            <Input label="Rate Per Kg" value={p.rate} onChangeText={(v) => updatePurchase(p.id, "rate", v)} keyboardType="decimal-pad" />
            <Text style={styles.totalLine}>Total: ৳ {currency((Number(p.kg) || 0) * (Number(p.rate) || 0))}</Text>
            <TouchableOpacity style={styles.dangerButton} onPress={() => deletePurchase(p.id)}>
              <Text style={styles.buttonText}>Delete</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    );
  };

  const renderPayments = () => {
    const farmerPayments = payments.filter((p) => p.farmerId === selectedFarmerId);
    const row = farmerSummary.find((r) => r.farmer.id === selectedFarmerId);
    return (
      <View>
        <Text style={styles.pageTitle}>Payment History</Text>
        <FarmerSelector />
        {row && (
          <View style={styles.card}>
            <Text style={styles.bold}>{row.farmer.memberId} - {row.farmer.name}</Text>
            <Text>Total Payable: ৳ {currency(row.payable)}</Text>
            <Text>Paid: ৳ {currency(row.paid)}</Text>
            <Text style={row.due > 0 ? styles.dueText : styles.paidText}>Due: ৳ {currency(row.due)}</Text>
          </View>
        )}
        <TouchableOpacity style={styles.primaryButton} onPress={addPayment}>
          <Text style={styles.buttonText}>+ Payment Entry</Text>
        </TouchableOpacity>
        {farmerPayments.map((p) => (
          <View key={p.id} style={styles.card}>
            <Input label="Date" value={p.date} onChangeText={(v) => updatePayment(p.id, "date", v)} />
            <Input label="Amount" value={p.amount} onChangeText={(v) => updatePayment(p.id, "amount", v)} keyboardType="decimal-pad" />
            <Input label="Note" value={p.note} onChangeText={(v) => updatePayment(p.id, "note", v)} />
            <TouchableOpacity style={styles.dangerButton} onPress={() => deletePayment(p.id)}>
              <Text style={styles.buttonText}>Delete</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    );
  };

  const renderReports = () => {
    const row = farmerSummary.find((r) => r.farmer.id === selectedFarmerId);
    if (!row) return null;
    return (
      <View>
        <Text style={styles.pageTitle}>Farmer Report</Text>
        <FarmerSelector />
        <View style={styles.reportCard}>
          <Text style={styles.reportTitle}>BD Coffee Farmer Statement</Text>
          <Text>Date: {new Date().toISOString().slice(0, 10)}</Text>
          <Text>Member ID: {row.farmer.memberId}</Text>
          <Text>Name: {row.farmer.name}</Text>
          <Text>Mobile: {row.farmer.mobile || "N/A"}</Text>
          <Text>NID: {row.farmer.nid || "N/A"}</Text>
          <Text>Land: {row.farmer.landSize || "N/A"} acre</Text>
          <Text>Lease Agreement: {row.farmer.leaseAgreementNo || "N/A"}</Text>
          <View style={styles.divider} />
          <Text>Total Coffee Supplied: {currency(row.totalKg)} kg</Text>
          <Text>Purchase Value: ৳ {currency(row.purchaseCost)}</Text>
          <Text>Sales Revenue Allocation: ৳ {currency(row.salesRevenue)}</Text>
          <Text>Expense Allocation: ৳ {currency(row.expense)}</Text>
          <Text>Net Profit Allocation: ৳ {currency(row.netProfit)}</Text>
          <Text>Profit Share: ৳ {currency(row.profitShare)}</Text>
          <View style={styles.divider} />
          <Text>Total Payable: ৳ {currency(row.payable)}</Text>
          <Text>Total Paid: ৳ {currency(row.paid)}</Text>
          <Text style={row.due > 0 ? styles.dueText : styles.paidText}>Due: ৳ {currency(row.due)}</Text>
        </View>
        <Text style={styles.helpText}>
          Note: এখন এটি report preview। পরের ধাপে expo-print যোগ করলে এখান থেকেই PDF তৈরি করা যাবে।
        </Text>
      </View>
    );
  };

  const renderSettings = () => (
    <View>
      <Text style={styles.pageTitle}>Calculation Settings</Text>
      <View style={styles.card}>
        <Input label="Sold Coffee Percent (%)" value={settings.salePercent} onChangeText={(v) => updateSetting("salePercent", v)} keyboardType="decimal-pad" />
        <Input label="Average Sale Price / Kg" value={settings.avgSalePrice} onChangeText={(v) => updateSetting("avgSalePrice", v)} keyboardType="decimal-pad" />
        <Input label="Average Expense / Kg" value={settings.avgExpensePerKg} onChangeText={(v) => updateSetting("avgExpensePerKg", v)} keyboardType="decimal-pad" />
        <Input label="Farmer Profit Share (%)" value={settings.profitSharePercent} onChangeText={(v) => updateSetting("profitSharePercent", v)} keyboardType="decimal-pad" />
      </View>
      <TouchableOpacity style={styles.dangerButton} onPress={resetDemoData}>
        <Text style={styles.buttonText}>Reset Demo Data</Text>
      </TouchableOpacity>
    </View>
  );

  const renderContent = () => {
    if (activeTab === "dashboard") return renderDashboard();
    if (activeTab === "farmers") return renderFarmers();
    if (activeTab === "purchase") return renderPurchase();
    if (activeTab === "payments") return renderPayments();
    if (activeTab === "reports") return renderReports();
    if (activeTab === "settings") return renderSettings();
    return null;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.appTitle}>BD Coffee</Text>
        <Text style={styles.appSubtitle}>Farmer Payment & Profit Share System</Text>
      </View>
      {renderTabs()}
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {renderContent()}
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ title, value }: { title: string; value: string }) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricTitle}>{title}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function Input({
  label,
  value,
  onChangeText,
  keyboardType = "default",
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: "default" | "number-pad" | "decimal-pad" | "phone-pad";
}) {
  return (
    <View style={styles.inputBlock}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f4f4f5",
  },
  header: {
    padding: 16,
    backgroundColor: "#1f2937",
  },
  appTitle: {
    color: "white",
    fontSize: 24,
    fontWeight: "800",
  },
  appSubtitle: {
    color: "#d1d5db",
    marginTop: 4,
  },
  tabBar: {
  height: 58,
  flexDirection: "row",
  backgroundColor: "white",
  borderBottomWidth: 1,
  borderBottomColor: "#e5e7eb",
},

tab: {
  height: 58,
  paddingHorizontal: 10,
  justifyContent: "center",
  alignItems: "center",
},

activeTab: {
  borderBottomWidth: 3,
  borderBottomColor: "#111827",
},
  tabText: {
    color: "#6b7280",
    fontWeight: "700",
  },
  activeTabText: {
    color: "#111827",
  },
  container: {
    flex: 1,
  },
  content: {
    padding: 14,
    paddingBottom: 40,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
    marginTop: 18,
    marginBottom: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metricCard: {
    width: "48%",
    backgroundColor: "white",
    padding: 12,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  metricTitle: {
    fontSize: 12,
    color: "#6b7280",
    fontWeight: "700",
  },
  metricValue: {
    fontSize: 18,
    color: "#111827",
    fontWeight: "900",
    marginTop: 6,
  },
  card: {
    backgroundColor: "white",
    padding: 14,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  rowCard: {
    backgroundColor: "white",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  farmerChip: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    backgroundColor: "#e5e7eb",
    borderRadius: 999,
    marginRight: 8,
    marginTop: 8,
  },
  activeFarmerChip: {
    backgroundColor: "#111827",
  },
  chipText: {
    color: "#111827",
    fontWeight: "700",
  },
  activeChipText: {
    color: "white",
  },
  inputBlock: {
    marginBottom: 10,
  },
  label: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "700",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 10,
    backgroundColor: "#fafafa",
    fontSize: 15,
  },
  primaryButton: {
    backgroundColor: "#111827",
    padding: 13,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 12,
  },
  dangerButton: {
    backgroundColor: "#991b1b",
    padding: 12,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  buttonText: {
    color: "white",
    fontWeight: "800",
  },
  bold: {
    fontWeight: "900",
    color: "#111827",
    marginBottom: 4,
  },
  dueText: {
    color: "#b91c1c",
    fontWeight: "900",
    marginTop: 4,
  },
  paidText: {
    color: "#166534",
    fontWeight: "900",
    marginTop: 4,
  },
  totalLine: {
    fontWeight: "900",
    fontSize: 16,
    marginVertical: 8,
  },
  reportCard: {
    backgroundColor: "white",
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  reportTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#111827",
    marginBottom: 10,
  },
  divider: {
    height: 1,
    backgroundColor: "#e5e7eb",
    marginVertical: 12,
  },
  helpText: {
    color: "#6b7280",
    marginTop: 10,
    lineHeight: 20,
  },
});
