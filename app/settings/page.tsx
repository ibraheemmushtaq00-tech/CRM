"use client";

import { useEffect, useState } from "react";
import { Building2, Save, Globe, DollarSign } from "lucide-react";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/Toast";

type Settings = {
  company_name: string;
  currency: string;
  currency_symbol: string;
  timezone: string;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    company_name: "",
    currency: "IQD",
    currency_symbol: "د.ع",
    timezone: "Asia/Baghdad",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [audit, setAudit] = useState<Array<{ id: number; user_name: string; action: string; entity: string; details: string; created_at: string }>>([]);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([fetch("/api/settings"), fetch("/api/audit")]).then(async ([s, a]) => {
      setSettings(await s.json());
      setAudit(await a.json());
      setLoading(false);
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      toast("تم حفظ الإعدادات");
      setSettings(await res.json());
    } else {
      toast("خطأ في الحفظ", "error");
    }
    setSaving(false);
  }

  const actionLabels: Record<string, string> = {
    create: "إنشاء", update: "تحديث", delete: "حذف",
  };

  if (loading) return <p className="text-center py-16 text-violet-400">جاري التحميل...</p>;

  return (
    <div className="animate-fade-in max-w-3xl">
      <div className="mb-6">
        <h1 className="text-xl font-extrabold text-violet-950">الإعدادات</h1>
        <p className="text-sm text-violet-400 mt-0.5">إعدادات الشركة والنظام</p>
      </div>

      <Card className="mb-5">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
            <Building2 size={18} className="text-violet-600" />
          </div>
          <div>
            <h2 className="font-bold text-violet-950">معلومات الشركة</h2>
            <p className="text-xs text-violet-400">تظهر في التقارير والواجهة</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <Input label="اسم الشركة" value={settings.company_name}
            onChange={(e) => setSettings({ ...settings, company_name: e.target.value })} />

          <div className="grid grid-cols-2 gap-4">
            <Select label="العملة" value={settings.currency}
              onChange={(e) => setSettings({ ...settings, currency: e.target.value })}>
              <option value="IQD">دينار عراقي (IQD)</option>
              <option value="SAR">ريال سعودي (SAR)</option>
              <option value="USD">دولار (USD)</option>
              <option value="EUR">يورو (EUR)</option>
              <option value="AED">درهم (AED)</option>
            </Select>
            <Input label="رمز العملة" value={settings.currency_symbol}
              onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })} />
          </div>

          <Select label="المنطقة الزمنية" value={settings.timezone}
            onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}>
            <option value="Asia/Baghdad">بغداد (GMT+3)</option>
            <option value="Asia/Riyadh">الرياض (GMT+3)</option>
            <option value="Asia/Dubai">دبي (GMT+4)</option>
            <option value="Africa/Cairo">القاهرة (GMT+2)</option>
          </Select>

          <Button type="submit" disabled={saving} className="w-full">
            <Save size={16} />
            {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-bold text-violet-950 mb-4">سجل النشاط</h2>
        {audit.length === 0 ? (
          <p className="text-violet-300 text-sm text-center py-6">لا يوجد نشاط بعد</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {audit.map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-3 rounded-xl bg-violet-50/50 text-sm">
                <div className="w-2 h-2 rounded-full bg-violet-400 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-violet-900">
                    <span className="font-semibold">{log.user_name || "النظام"}</span>
                    {" — "}
                    {actionLabels[log.action] || log.action}
                    {" "}
                    <span className="text-violet-500">{log.entity}</span>
                  </p>
                  {log.details && <p className="text-xs text-violet-400 mt-0.5">{log.details}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
