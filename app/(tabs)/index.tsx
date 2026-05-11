import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "BD_COFFEE_MOBILE_READY_V1";
const today = () => new Date().toISOString().slice(0, 10);
const fmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString("en-BD", { maximumFractionDigits: 2 }) : "0");

type Farmer = {
  id: string;
  memberId: string;
  name: string;
  mobile: string;
  nid: string;
  address: string;
  landSize: string;
  coffeeVariety: string;
};

type Purchase = { id: string; farmerId: string; date: string; kg: string; rate: string };
type Sale = { id: string; date: string; buyerName: string; kg: string; rate: string };
type Expense = { id: string; date: string; category: string; amount: string; note: string };
type Payment = { id: string; farmerId: string; date: string; amount: string; note: string };
type WarehouseItem = {
  id: string;
  date: string;
  type: "Raw Coffee" | "Processed Coffee" | "Export Ready" | "Damaged Stock";
  kg: string;
  note: string;
};
type User = { id: string; name: string; role: "Admin" | "Staff"; pin: string };

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [selectedFarmerId, setSelectedFarmerId] = useState("f1");
  const [isEditMode, setIsEditMode] = useState(true);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginRole, setLoginRole] = useState<"Admin" | "Staff" | "Farmer">("Admin");
  const [loginPin, setLoginPin] = useState("");
  const [farmerMobile, setFarmerMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [currentUser, setCurrentUser] = useState({ name: "", role: "", farmerId: "" });

  const [users, setUsers] = useState<User[]>([
    { id: "u1", name: "Admin User", role: "Admin", pin: "1234" },
    { id: "u2", name: "Staff User", role: "Staff", pin: "2222" },
  ]);

  const [settings, setSettings] = useState({
    profitSharePercent: "20",
    lowStockAlertKg: "20",
    pinLockEnabled: "yes",
  });

  const [farmers, setFarmers] = useState<Farmer[]>([
    { id: "f1", memberId: "BDC-F-0001", name: "মোখলেছুর", mobile: "01700000001", nid: "", address: "", landSize: "1.5", coffeeVariety: "Arabica" },
    { id: "f2", memberId: "BDC-F-0002", name: "মোমদাদুল", mobile: "01700000002", nid: "", address: "", landSize: "2", coffeeVariety: "Arabica" },
  ]);

  const [purchases, setPurchases] = useState<Purchase[]>([
    { id: "p1", farmerId: "f1", date: today(), kg: "28", rate: "800" },
    { id: "p2", farmerId: "f2", date: today(), kg: "30", rate: "800" },
  ]);

  const [sales, setSales] = useState<Sale[]>([
    { id: "s1", date: today(), buyerName: "Local Buyer", kg: "15", rate: "3000" },
  ]);

  const [expenses, setExpenses] = useState<Expense[]>([
    { id: "e1", date: today(), category: "Processing + Transport + Salary + Marketing", amount: "11250", note: "Total cost for sold coffee" },
  ]);

  const [payments, setPayments] = useState<Payment[]>([]);

  const [warehouseItems, setWarehouseItems] = useState<WarehouseItem[]>([
    { id: "w1", date: today(), type: "Raw Coffee", kg: "20", note: "Raw coffee in warehouse" },
    { id: "w2", date: today(), type: "Processed Coffee", kg: "12", note: "Processed coffee" },
    { id: "w3", date: today(), type: "Export Ready", kg: "8", note: "Ready for export" },
    { id: "w4", date: today(), type: "Damaged Stock", kg: "3", note: "Damaged / rejected stock" },
  ]);

  const selectedFarmer = farmers.find((f) => f.id === selectedFarmerId) || farmers[0];

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (loaded) saveLocalData();
  }, [farmers, purchases, sales, expenses, payments, warehouseItems, settings, users, loaded]);

  const payload = () => ({ farmers, purchases, sales, expenses, payments, warehouseItems, settings, users });

  const loadData = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data.farmers) setFarmers(data.farmers);
        if (data.purchases) setPurchases(data.purchases);
        if (data.sales) setSales(data.sales);
        if (data.expenses) setExpenses(data.expenses);
        if (data.payments) setPayments(data.payments);
        if (data.warehouseItems) setWarehouseItems(data.warehouseItems);
        if (data.settings) setSettings(data.settings);
        if (data.users) setUsers(data.users);
        if (data.farmers?.[0]?.id) setSelectedFarmerId(data.farmers[0].id);
      }
    } catch {
      Alert.alert("Load Error", "Saved data load করা যায়নি।");
    } finally {
      setLoaded(true);
    }
  };

  const saveLocalData = async () => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload()));
    } catch {
      Alert.alert("Save Error", "Data save করা যায়নি।");
    }
  };

  const saveNow = async () => {
    await saveLocalData();
    setIsEditMode(false);
    Alert.alert("Saved", "সব data save হয়েছে।");
  };

  const requireEdit = () => {
    if (!isEditMode) {
      Alert.alert("Edit Mode Off", "Data change করতে আগে Edit চাপুন।");
      return false;
    }
    return true;
  };

  const summary = useMemo(() => {
    const totalPurchasedKg = purchases.reduce((sum, p) => sum + Number(p.kg || 0), 0);
    const totalPurchaseCost = purchases.reduce((sum, p) => sum + Number(p.kg || 0) * Number(p.rate || 0), 0);
    const totalSoldKg = sales.reduce((sum, s) => sum + Number(s.kg || 0), 0);
    const salesRevenue = sales.reduce((sum, s) => sum + Number(s.kg || 0) * Number(s.rate || 0), 0);
    const totalExpense = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const soldRate = totalPurchasedKg > 0 ? totalSoldKg / totalPurchasedKg : 0;
    const avgSalePrice = totalSoldKg > 0 ? salesRevenue / totalSoldKg : 0;
    const avgExpensePerKg = totalSoldKg > 0 ? totalExpense / totalSoldKg : 0;
    const profitShareRate = Number(settings.profitSharePercent || 0) / 100;

    const farmerRows = farmers.map((farmer) => {
      const farmerPurchases = purchases.filter((p) => p.farmerId === farmer.id);
      const farmerPayments = payments.filter((p) => p.farmerId === farmer.id);
      const suppliedKg = farmerPurchases.reduce((sum, p) => sum + Number(p.kg || 0), 0);
      const purchaseValue = farmerPurchases.reduce((sum, p) => sum + Number(p.kg || 0) * Number(p.rate || 0), 0);
      const avgPurchaseRate = suppliedKg > 0 ? purchaseValue / suppliedKg : 0;
      const soldKg = suppliedKg * soldRate;
      const remainingKg = suppliedKg - soldKg;
      const revenueAllocation = soldKg * avgSalePrice;
      const soldPurchaseCost = soldKg * avgPurchaseRate;
      const expenseAllocation = soldKg * avgExpensePerKg;
      const netProfit = revenueAllocation - soldPurchaseCost - expenseAllocation;
      const profitShare = Math.max(netProfit, 0) * profitShareRate;
      const paid = farmerPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const payable = purchaseValue + profitShare;
      const due = payable - paid;

      return {
        farmer,
        suppliedKg,
        purchaseValue,
        soldKg,
        remainingKg,
        revenueAllocation,
        soldPurchaseCost,
        expenseAllocation,
        netProfit,
        profitShare,
        paid,
        payable,
        due,
        contributionPercent: totalPurchasedKg > 0 ? (suppliedKg / totalPurchasedKg) * 100 : 0,
        soldPercent: soldRate * 100,
      };
    });

    const totalProfitShare = farmerRows.reduce((sum, r) => sum + r.profitShare, 0);
    const totalPaid = farmerRows.reduce((sum, r) => sum + r.paid, 0);
    const totalDue = farmerRows.reduce((sum, r) => sum + r.due, 0);
    const companyNetProfit = salesRevenue - totalPurchaseCost - totalExpense;
    const companyProfitAfterShare = companyNetProfit - totalProfitShare;
    const currentStock = totalPurchasedKg - totalSoldKg;
    const avgPurchaseRate = totalPurchasedKg > 0 ? totalPurchaseCost / totalPurchasedKg : 0;
    const inventoryValue = currentStock * avgPurchaseRate;

    const rawCoffee = warehouseItems.filter((w) => w.type === "Raw Coffee").reduce((sum, w) => sum + Number(w.kg || 0), 0);
    const processedCoffee = warehouseItems.filter((w) => w.type === "Processed Coffee").reduce((sum, w) => sum + Number(w.kg || 0), 0);
    const exportReadyCoffee = warehouseItems.filter((w) => w.type === "Export Ready").reduce((sum, w) => sum + Number(w.kg || 0), 0);
    const damagedStock = warehouseItems.filter((w) => w.type === "Damaged Stock").reduce((sum, w) => sum + Number(w.kg || 0), 0);
    const warehouseTotal = rawCoffee + processedCoffee + exportReadyCoffee + damagedStock;
    const usableStock = rawCoffee + processedCoffee + exportReadyCoffee;

    return {
      totalPurchasedKg,
      totalPurchaseCost,
      totalSoldKg,
      salesRevenue,
      totalExpense,
      soldPercent: soldRate * 100,
      farmerRows,
      totalProfitShare,
      totalPaid,
      totalDue,
      companyNetProfit,
      companyProfitAfterShare,
      currentStock,
      inventoryValue,
      rawCoffee,
      processedCoffee,
      exportReadyCoffee,
      damagedStock,
      warehouseTotal,
      usableStock,
    };
  }, [farmers, purchases, sales, expenses, payments, warehouseItems, settings]);

  const currentFarmerRow = summary.farmerRows.find((r) => r.farmer.id === selectedFarmerId);

  const sendOtp = () => {
    const farmer = farmers.find((f) => f.mobile.trim() === farmerMobile.trim());
    if (!farmer) return Alert.alert("Farmer Not Found", "এই mobile number দিয়ে farmer পাওয়া যায়নি।");
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setOtpSent(true);
    Alert.alert("Demo OTP", `Your OTP is ${code}`);
  };

  const handleLogin = () => {
    if (loginRole === "Farmer") {
      const farmer = farmers.find((f) => f.mobile.trim() === farmerMobile.trim());
      if (!farmer) return Alert.alert("Farmer Not Found", "এই mobile number দিয়ে farmer পাওয়া যায়নি।");
      if (!otpSent || otp !== generatedOtp) return Alert.alert("Invalid OTP", "OTP সঠিক নয়।");
      setSelectedFarmerId(farmer.id);
      setCurrentUser({ name: farmer.name, role: "Farmer", farmerId: farmer.id });
      setActiveTab("myAccount");
      setIsLoggedIn(true);
      return;
    }

    const user = users.find((u) => u.role === loginRole && u.pin === loginPin);
    if (!user) return Alert.alert("Login Failed", "PIN ভুল হয়েছে।");
    setCurrentUser({ name: user.name, role: user.role, farmerId: "" });
    setIsLoggedIn(true);
  };

  const logout = () => {
    setIsLoggedIn(false);
    setLoginPin("");
    setFarmerMobile("");
    setOtp("");
    setOtpSent(false);
    setGeneratedOtp("");
    setCurrentUser({ name: "", role: "", farmerId: "" });
    setActiveTab("dashboard");
  };

  const updateFarmer = (field: keyof Farmer, value: string) => {
    if (!requireEdit()) return;
    setFarmers((prev) => prev.map((f) => (f.id === selectedFarmerId ? { ...f, [field]: value } : f)));
  };

  const addFarmer = () => {
    if (!requireEdit()) return;
    const id = `f${Date.now()}`;
    const count = farmers.length + 1;
    setFarmers((prev) => [
      ...prev,
      {
        id,
        memberId: `BDC-F-${String(count).padStart(4, "0")}`,
        name: `Farmer ${count}`,
        mobile: "",
        nid: "",
        address: "",
        landSize: "1",
        coffeeVariety: "Arabica",
      },
    ]);
    setSelectedFarmerId(id);
  };

  const addPurchase = () => {
    if (!requireEdit()) return;
    setPurchases((prev) => [...prev, { id: `p${Date.now()}`, farmerId: selectedFarmerId, date: today(), kg: "0", rate: "800" }]);
  };

  const updatePurchase = (id: string, field: keyof Purchase, value: string) => {
    if (!requireEdit()) return;
    setPurchases((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const addSale = () => {
    if (!requireEdit()) return;
    setSales((prev) => [...prev, { id: `s${Date.now()}`, date: today(), buyerName: "", kg: "0", rate: "3000" }]);
  };

  const updateSale = (id: string, field: keyof Sale, value: string) => {
    if (!requireEdit()) return;
    setSales((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const addExpense = (category = "Processing") => {
    if (!requireEdit()) return;
    setExpenses((prev) => [...prev, { id: `e${Date.now()}`, date: today(), category, amount: "0", note: category }]);
  };

  const updateExpense = (id: string, field: keyof Expense, value: string) => {
    if (!requireEdit()) return;
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, [field]: value } : e)));
  };

  const addPayment = () => {
    if (!requireEdit()) return;
    setPayments((prev) => [...prev, { id: `pay${Date.now()}`, farmerId: selectedFarmerId, date: today(), amount: "0", note: "Payment" }]);
  };

  const updatePayment = (id: string, field: keyof Payment, value: string) => {
    if (!requireEdit()) return;
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
  };

  const addWarehouseItem = (type: WarehouseItem["type"]) => {
    if (!requireEdit()) return;
    setWarehouseItems((prev) => [...prev, { id: `w${Date.now()}`, date: today(), type, kg: "0", note: `${type} stock entry` }]);
  };

  const updateWarehouseItem = (id: string, field: keyof WarehouseItem, value: string) => {
    if (!requireEdit()) return;
    setWarehouseItems((prev) => prev.map((w) => (w.id === id ? { ...w, [field]: value } : w)));
  };

  const deleteById = (setter: any, id: string) => {
    if (!requireEdit()) return;
    setter((prev: any[]) => prev.filter((x) => x.id !== id));
  };

  const resetData = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    Alert.alert("Reset Done", "App restart করলে demo data ফিরে আসবে।");
  };

  function FarmerSelector() {
    if (currentUser.role === "Farmer") return null;
    return (
      <View style={styles.card}>
        <Text style={styles.label}>Farmer Select</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {farmers.map((f) => (
            <TouchableOpacity key={f.id} style={[styles.chip, selectedFarmerId === f.id && styles.activeChip]} onPress={() => setSelectedFarmerId(f.id)}>
              <Text style={[styles.chipText, selectedFarmerId === f.id && styles.activeChipText]}>{f.memberId}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }

  function renderDashboard() {
    return (
      <View>
        <Text style={styles.pageTitle}>Dashboard</Text>
        <View style={styles.grid}>
          <Metric title="Total Farmers" value={String(farmers.length)} />
          <Metric title="Purchased" value={`${fmt(summary.totalPurchasedKg)} kg`} />
          <Metric title="Sold" value={`${fmt(summary.totalSoldKg)} kg`} />
          <Metric title="Sold %" value={`${fmt(summary.soldPercent)}%`} />
          <Metric title="Current Stock" value={`${fmt(summary.currentStock)} kg`} />
          <Metric title="Inventory Value" value={`৳ ${fmt(summary.inventoryValue)}`} />
          <Metric title="Sales Revenue" value={`৳ ${fmt(summary.salesRevenue)}`} />
          <Metric title="Total Expense" value={`৳ ${fmt(summary.totalExpense)}`} />
          <Metric title="Net Profit" value={`৳ ${fmt(summary.companyNetProfit)}`} />
          <Metric title="Farmer Share" value={`৳ ${fmt(summary.totalProfitShare)}`} />
          <Metric title="Company Profit" value={`৳ ${fmt(summary.companyProfitAfterShare)}`} />
          <Metric title="Total Due" value={`৳ ${fmt(summary.totalDue)}`} />
        </View>

        <Text style={styles.sectionTitle}>Farmer Summary</Text>
        {summary.farmerRows.map((row) => (
          <View key={row.farmer.id} style={styles.rowCard}>
            <Text style={styles.bold}>{row.farmer.memberId} - {row.farmer.name}</Text>
            <Text>Supplied: {fmt(row.suppliedKg)} kg | Sold: {fmt(row.soldKg)} kg</Text>
            <Text>Profit Share: ৳ {fmt(row.profitShare)}</Text>
            <Text style={row.due > 0 ? styles.dueText : styles.paidText}>Due: ৳ {fmt(row.due)}</Text>
          </View>
        ))}
      </View>
    );
  }

  function renderFarmers() {
    return (
      <View>
        <Text style={styles.pageTitle}>Farmer Profile</Text>
        <FarmerSelector />
        <View style={styles.card}>
          <Input label="Member ID" value={selectedFarmer.memberId} onChangeText={(v) => updateFarmer("memberId", v)} />
          <Input label="Name" value={selectedFarmer.name} onChangeText={(v) => updateFarmer("name", v)} />
          <Input label="Mobile" value={selectedFarmer.mobile} onChangeText={(v) => updateFarmer("mobile", v)} keyboardType="phone-pad" />
          <Input label="NID" value={selectedFarmer.nid} onChangeText={(v) => updateFarmer("nid", v)} keyboardType="number-pad" />
          <Input label="Address" value={selectedFarmer.address} onChangeText={(v) => updateFarmer("address", v)} />
          <Input label="Land Size" value={selectedFarmer.landSize} onChangeText={(v) => updateFarmer("landSize", v)} keyboardType="decimal-pad" />
          <Input label="Coffee Variety" value={selectedFarmer.coffeeVariety} onChangeText={(v) => updateFarmer("coffeeVariety", v)} />
        </View>
        <TouchableOpacity style={styles.primaryButton} onPress={addFarmer}><Text style={styles.buttonText}>+ Add Farmer</Text></TouchableOpacity>
      </View>
    );
  }

  function renderPurchase() {
    const rows = purchases.filter((p) => p.farmerId === selectedFarmerId);
    return (
      <View>
        <Text style={styles.pageTitle}>Purchase</Text>
        <FarmerSelector />
        <TouchableOpacity style={styles.primaryButton} onPress={addPurchase}><Text style={styles.buttonText}>+ Purchase Entry</Text></TouchableOpacity>
        {rows.map((p) => (
          <View key={p.id} style={styles.card}>
            <Input label="Date" value={p.date} onChangeText={(v) => updatePurchase(p.id, "date", v)} />
            <Input label="Coffee Kg" value={p.kg} onChangeText={(v) => updatePurchase(p.id, "kg", v)} keyboardType="decimal-pad" />
            <Input label="Rate / Kg" value={p.rate} onChangeText={(v) => updatePurchase(p.id, "rate", v)} keyboardType="decimal-pad" />
            <Text style={styles.totalLine}>Total: ৳ {fmt(Number(p.kg || 0) * Number(p.rate || 0))}</Text>
            <TouchableOpacity style={styles.dangerButton} onPress={() => deleteById(setPurchases, p.id)}><Text style={styles.buttonText}>Delete</Text></TouchableOpacity>
          </View>
        ))}
      </View>
    );
  }

  function renderSales() {
    return (
      <View>
        <Text style={styles.pageTitle}>Sales</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={addSale}><Text style={styles.buttonText}>+ Sales Entry</Text></TouchableOpacity>
        {sales.map((s) => (
          <View key={s.id} style={styles.card}>
            <Input label="Date" value={s.date} onChangeText={(v) => updateSale(s.id, "date", v)} />
            <Input label="Buyer Name" value={s.buyerName} onChangeText={(v) => updateSale(s.id, "buyerName", v)} />
            <Input label="Sold Kg" value={s.kg} onChangeText={(v) => updateSale(s.id, "kg", v)} keyboardType="decimal-pad" />
            <Input label="Rate / Kg" value={s.rate} onChangeText={(v) => updateSale(s.id, "rate", v)} keyboardType="decimal-pad" />
            <Text style={styles.totalLine}>Revenue: ৳ {fmt(Number(s.kg || 0) * Number(s.rate || 0))}</Text>
            <TouchableOpacity style={styles.dangerButton} onPress={() => deleteById(setSales, s.id)}><Text style={styles.buttonText}>Delete</Text></TouchableOpacity>
          </View>
        ))}
      </View>
    );
  }

  function renderExpenses() {
    return (
      <View>
        <Text style={styles.pageTitle}>Expenses</Text>
        <View style={styles.quickButtonRow}>
          {["Processing", "Transport", "Salary", "Marketing", "Other"].map((c) => (
            <TouchableOpacity key={c} style={styles.quickButton} onPress={() => addExpense(c)}><Text style={styles.quickButtonText}>+ {c}</Text></TouchableOpacity>
          ))}
        </View>
        {expenses.map((e) => (
          <View key={e.id} style={styles.card}>
            <Input label="Date" value={e.date} onChangeText={(v) => updateExpense(e.id, "date", v)} />
            <Input label="Category" value={e.category} onChangeText={(v) => updateExpense(e.id, "category", v)} />
            <Input label="Amount" value={e.amount} onChangeText={(v) => updateExpense(e.id, "amount", v)} keyboardType="decimal-pad" />
            <Input label="Note" value={e.note} onChangeText={(v) => updateExpense(e.id, "note", v)} />
            <TouchableOpacity style={styles.dangerButton} onPress={() => deleteById(setExpenses, e.id)}><Text style={styles.buttonText}>Delete</Text></TouchableOpacity>
          </View>
        ))}
      </View>
    );
  }

  function renderStock() {
    return (
      <View>
        <Text style={styles.pageTitle}>Warehouse / Inventory</Text>
        <View style={styles.grid}>
          <Metric title="System Stock" value={`${fmt(summary.currentStock)} kg`} />
          <Metric title="Warehouse Total" value={`${fmt(summary.warehouseTotal)} kg`} />
          <Metric title="Usable Stock" value={`${fmt(summary.usableStock)} kg`} />
          <Metric title="Stock Value" value={`৳ ${fmt(summary.inventoryValue)}`} />
          <Metric title="Raw Coffee" value={`${fmt(summary.rawCoffee)} kg`} />
          <Metric title="Processed" value={`${fmt(summary.processedCoffee)} kg`} />
          <Metric title="Export Ready" value={`${fmt(summary.exportReadyCoffee)} kg`} />
          <Metric title="Damaged" value={`${fmt(summary.damagedStock)} kg`} />
        </View>

        <View style={styles.quickButtonRow}>
          {(["Raw Coffee", "Processed Coffee", "Export Ready", "Damaged Stock"] as WarehouseItem["type"][]).map((type) => (
            <TouchableOpacity key={type} style={styles.quickButton} onPress={() => addWarehouseItem(type)}><Text style={styles.quickButtonText}>+ {type}</Text></TouchableOpacity>
          ))}
        </View>

        {warehouseItems.map((w) => (
          <View key={w.id} style={styles.card}>
            <Input label="Date" value={w.date} onChangeText={(v) => updateWarehouseItem(w.id, "date", v)} />
            <Input label="Type" value={w.type} onChangeText={(v) => updateWarehouseItem(w.id, "type", v as any)} />
            <Input label="Kg" value={w.kg} onChangeText={(v) => updateWarehouseItem(w.id, "kg", v)} keyboardType="decimal-pad" />
            <Input label="Note" value={w.note} onChangeText={(v) => updateWarehouseItem(w.id, "note", v)} />
            <TouchableOpacity style={styles.dangerButton} onPress={() => deleteById(setWarehouseItems, w.id)}><Text style={styles.buttonText}>Delete</Text></TouchableOpacity>
          </View>
        ))}
      </View>
    );
  }

  function renderPayments() {
    const rows = payments.filter((p) => p.farmerId === selectedFarmerId);
    return (
      <View>
        <Text style={styles.pageTitle}>Payments</Text>
        <FarmerSelector />
        {currentFarmerRow && (
          <View style={styles.card}>
            <Text style={styles.bold}>{currentFarmerRow.farmer.name}</Text>
            <Text>Payable: ৳ {fmt(currentFarmerRow.payable)}</Text>
            <Text>Paid: ৳ {fmt(currentFarmerRow.paid)}</Text>
            <Text style={currentFarmerRow.due > 0 ? styles.dueText : styles.paidText}>Due: ৳ {fmt(currentFarmerRow.due)}</Text>
          </View>
        )}
        <TouchableOpacity style={styles.primaryButton} onPress={addPayment}><Text style={styles.buttonText}>+ Payment Entry</Text></TouchableOpacity>
        {rows.map((p) => (
          <View key={p.id} style={styles.card}>
            <Input label="Date" value={p.date} onChangeText={(v) => updatePayment(p.id, "date", v)} />
            <Input label="Amount" value={p.amount} onChangeText={(v) => updatePayment(p.id, "amount", v)} keyboardType="decimal-pad" />
            <Input label="Note" value={p.note} onChangeText={(v) => updatePayment(p.id, "note", v)} />
            <TouchableOpacity style={styles.dangerButton} onPress={() => deleteById(setPayments, p.id)}><Text style={styles.buttonText}>Delete</Text></TouchableOpacity>
          </View>
        ))}
      </View>
    );
  }

  function renderReport() {
    const row = currentFarmerRow;
    if (!row) return null;
    return (
      <View>
        <Text style={styles.pageTitle}>{currentUser.role === "Farmer" ? "My Report" : "Farmer Report"}</Text>
        <FarmerSelector />
        <View style={styles.reportCard}>
          <Text style={styles.reportTitle}>BD Coffee Statement</Text>
          <Text>Farmer ID: {row.farmer.memberId}</Text>
          <Text>Name: {row.farmer.name}</Text>
          <Text>Mobile: {row.farmer.mobile}</Text>
          <View style={styles.divider} />
          <Text>Total Supplied: {fmt(row.suppliedKg)} kg</Text>
          <Text>Sold Percent: {fmt(row.soldPercent)}%</Text>
          <Text>Sold Allocation: {fmt(row.soldKg)} kg</Text>
          <Text>Remaining Stock: {fmt(row.remainingKg)} kg</Text>
          <Text>Sales Allocation: ৳ {fmt(row.revenueAllocation)}</Text>
          <Text>Expense Allocation: ৳ {fmt(row.expenseAllocation)}</Text>
          <Text>Net Profit: ৳ {fmt(row.netProfit)}</Text>
          <Text>20% Profit Share: ৳ {fmt(row.profitShare)}</Text>
          <View style={styles.divider} />
          <Text>Payable: ৳ {fmt(row.payable)}</Text>
          <Text>Paid: ৳ {fmt(row.paid)}</Text>
          <Text style={row.due > 0 ? styles.dueText : styles.paidText}>Due: ৳ {fmt(row.due)}</Text>
        </View>
      </View>
    );
  }

  function renderSettings() {
    return (
      <View>
        <Text style={styles.pageTitle}>Settings</Text>
        <View style={styles.card}>
          <Text style={styles.bold}>Auto Sold Coffee Percent</Text>
          <Text>{fmt(summary.totalSoldKg)} kg sold out of {fmt(summary.totalPurchasedKg)} kg</Text>
          <Text style={styles.paidText}>{fmt(summary.soldPercent)}% sold automatically calculated</Text>
        </View>
        <View style={styles.card}>
          <Input label="Farmer Profit Share (%)" value={settings.profitSharePercent} onChangeText={(v) => setSettings((p) => ({ ...p, profitSharePercent: v }))} keyboardType="decimal-pad" />
          <Input label="Low Stock Alert Kg" value={settings.lowStockAlertKg} onChangeText={(v) => setSettings((p) => ({ ...p, lowStockAlertKg: v }))} keyboardType="decimal-pad" />
          <Input label="PIN Lock Enabled (yes/no)" value={settings.pinLockEnabled} onChangeText={(v) => setSettings((p) => ({ ...p, pinLockEnabled: v }))} />
        </View>
        <TouchableOpacity style={styles.dangerButton} onPress={resetData}><Text style={styles.buttonText}>Reset Local Data</Text></TouchableOpacity>
      </View>
    );
  }

  if (!isLoggedIn && settings.pinLockEnabled === "yes") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loginScreen}>
          <Text style={styles.loginTitle}>BD Coffee Login</Text>
          <Text style={styles.helpText}>Admin PIN: 1234 | Staff PIN: 2222</Text>
          <View style={styles.roleRow}>
            {["Admin", "Staff", "Farmer"].map((role) => (
              <TouchableOpacity key={role} style={[styles.roleButton, loginRole === role && styles.activeRoleButton]} onPress={() => setLoginRole(role as any)}>
                <Text style={[styles.roleButtonText, loginRole === role && styles.activeRoleButtonText]}>{role}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {loginRole === "Farmer" ? (
            <>
              <TextInput style={styles.input} placeholder="Farmer Mobile" value={farmerMobile} onChangeText={setFarmerMobile} keyboardType="phone-pad" />
              <TouchableOpacity style={styles.primaryButton} onPress={sendOtp}><Text style={styles.buttonText}>{otpSent ? "Resend OTP" : "Send OTP"}</Text></TouchableOpacity>
              {otpSent && <TextInput style={styles.input} placeholder="OTP" value={otp} onChangeText={setOtp} keyboardType="number-pad" />}
              <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}><Text style={styles.buttonText}>Farmer Login</Text></TouchableOpacity>
            </>
          ) : (
            <>
              <TextInput style={styles.input} placeholder="PIN" value={loginPin} onChangeText={setLoginPin} secureTextEntry keyboardType="number-pad" />
              <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}><Text style={styles.buttonText}>Login</Text></TouchableOpacity>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const tabs = currentUser.role === "Farmer"
    ? [["myAccount", "My Account"], ["reports", "My Report"]]
    : [["dashboard", "Dashboard"], ["farmers", "Farmers"], ["purchase", "Purchase"], ["sales", "Sales"], ["expenses", "Expenses"], ["stock", "Stock"], ["payments", "Payments"], ["reports", "Reports"], ["settings", "Settings"]];

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.appTitle}>BD Coffee</Text>
          <Text style={styles.appSubtitle}>{currentUser.role}: {currentUser.name}</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={logout}><Text style={styles.logoutText}>Lock</Text></TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabBar} contentContainerStyle={styles.tabContent}>
        {tabs.map(([key, label]) => (
          <TouchableOpacity key={key} style={[styles.tab, activeTab === key && styles.activeTab]} onPress={() => setActiveTab(key)}>
            <Text style={[styles.tabText, activeTab === key && styles.activeTabText]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.saveBar}>
        <TouchableOpacity style={[styles.smallButton, isEditMode && styles.editOn]} onPress={() => setIsEditMode((v) => !v)}>
          <Text style={[styles.smallButtonText, isEditMode && styles.editOnText]}>{isEditMode ? "Editing ON" : "Edit"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.saveButton} onPress={saveNow}><Text style={styles.saveButtonText}>Save</Text></TouchableOpacity>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {activeTab === "dashboard" && renderDashboard()}
        {activeTab === "farmers" && renderFarmers()}
        {activeTab === "purchase" && renderPurchase()}
        {activeTab === "sales" && renderSales()}
        {activeTab === "expenses" && renderExpenses()}
        {activeTab === "stock" && renderStock()}
        {activeTab === "payments" && renderPayments()}
        {activeTab === "reports" && renderReport()}
        {activeTab === "myAccount" && renderReport()}
        {activeTab === "settings" && renderSettings()}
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
      <TextInput style={styles.input} value={value} onChangeText={onChangeText} keyboardType={keyboardType} placeholder={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f4f4f5" },
  loginScreen: { flex: 1, justifyContent: "center", padding: 22 },
  loginTitle: { fontSize: 30, fontWeight: "900", color: "#111827", marginBottom: 12 },
  header: { backgroundColor: "#1f2937", padding: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  appTitle: { color: "white", fontSize: 24, fontWeight: "900" },
  appSubtitle: { color: "#d1d5db", marginTop: 4 },
  logoutButton: { backgroundColor: "#374151", paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999 },
  logoutText: { color: "white", fontWeight: "800" },
  tabBar: { height: 56, backgroundColor: "white", borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  tabContent: { height: 56, alignItems: "center", paddingHorizontal: 4 },
  tab: { height: 56, justifyContent: "center", paddingHorizontal: 14 },
  activeTab: { borderBottomWidth: 3, borderBottomColor: "#111827" },
  tabText: { color: "#6b7280", fontWeight: "800" },
  activeTabText: { color: "#111827" },
  saveBar: { height: 54, flexDirection: "row", gap: 8, padding: 10, backgroundColor: "white", borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  smallButton: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: "#e5e7eb" },
  editOn: { backgroundColor: "#111827" },
  smallButtonText: { color: "#111827", fontWeight: "900" },
  editOnText: { color: "white" },
  saveButton: { flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: "#166534" },
  saveButtonText: { color: "white", fontWeight: "900" },
  container: { flex: 1 },
  content: { padding: 14, paddingBottom: 40 },
  pageTitle: { fontSize: 22, fontWeight: "900", color: "#111827", marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "900", color: "#111827", marginTop: 16, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  metricCard: { width: "48%", backgroundColor: "white", padding: 12, borderRadius: 14, marginBottom: 10, elevation: 2 },
  metricTitle: { fontSize: 12, color: "#6b7280", fontWeight: "800" },
  metricValue: { fontSize: 17, color: "#111827", fontWeight: "900", marginTop: 6 },
  card: { backgroundColor: "white", padding: 14, borderRadius: 16, marginBottom: 12, elevation: 2 },
  rowCard: { backgroundColor: "white", padding: 12, borderRadius: 12, marginBottom: 8 },
  reportCard: { backgroundColor: "white", padding: 18, borderRadius: 16, borderWidth: 1, borderColor: "#d1d5db" },
  reportTitle: { fontSize: 20, fontWeight: "900", color: "#111827", marginBottom: 10 },
  divider: { height: 1, backgroundColor: "#e5e7eb", marginVertical: 12 },
  chip: { paddingVertical: 9, paddingHorizontal: 12, backgroundColor: "#e5e7eb", borderRadius: 999, marginRight: 8, marginTop: 8 },
  activeChip: { backgroundColor: "#111827" },
  chipText: { color: "#111827", fontWeight: "800" },
  activeChipText: { color: "white" },
  inputBlock: { marginBottom: 10 },
  label: { fontSize: 13, color: "#374151", fontWeight: "800", marginBottom: 6 },
  input: { borderWidth: 1, borderColor: "#d1d5db", borderRadius: 12, padding: 10, backgroundColor: "#fafafa", fontSize: 15 },
  primaryButton: { backgroundColor: "#111827", padding: 13, borderRadius: 14, alignItems: "center", marginBottom: 12 },
  dangerButton: { backgroundColor: "#991b1b", padding: 12, borderRadius: 12, alignItems: "center", marginTop: 6 },
  buttonText: { color: "white", fontWeight: "900" },
  roleRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  roleButton: { flex: 1, padding: 12, borderRadius: 14, alignItems: "center", backgroundColor: "#e5e7eb" },
  activeRoleButton: { backgroundColor: "#111827" },
  roleButtonText: { color: "#111827", fontWeight: "900" },
  activeRoleButtonText: { color: "white" },
  quickButtonRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  quickButton: { backgroundColor: "#e5e7eb", paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, marginBottom: 6 },
  quickButtonText: { fontWeight: "900", color: "#111827" },
  bold: { fontWeight: "900", color: "#111827", marginBottom: 4 },
  dueText: { color: "#b91c1c", fontWeight: "900", marginTop: 4 },
  paidText: { color: "#166534", fontWeight: "900", marginTop: 4 },
  totalLine: { fontWeight: "900", fontSize: 16, marginVertical: 8 },
  helpText: { color: "#6b7280", marginTop: 10, lineHeight: 20 },
});
