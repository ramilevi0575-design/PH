
import React, { useState, useEffect } from 'react';
import { Parasha } from '@/api/entities';
import { Subscriber } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Send, CalendarDays, Save, CheckCircle, Clipboard, ClipboardCheck, Download, AlertTriangle } from 'lucide-react'; // Added Download and AlertTriangle
import { Alert } from '@/components/ui/alert';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const planKeys = {
    'ילד': 'link_boy',
    'ילדה': 'link_girl',
    'מבוגר/ת': 'link_adult'
};

const normalizePlan = (plan) => {
    if (['ילד', 'ילדים'].includes(plan)) return 'ילד';
    if (['ילדה', 'ילדות'].includes(plan)) return 'ילדה';
    if (['מבוגר/ת', 'מבוגרים', 'מבוגר'].includes(plan)) return 'מבוגר/ת';
    return plan;
};

export default function AdminPage() {
  const [parashot, setParashot] = useState([]);
  const [selectedParashaId, setSelectedParashaId] = useState('');
  const [currentParasha, setCurrentParasha] = useState(null);
  
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false); // New state for error messages
  const [errorMessage, setErrorMessage] = useState(''); // New state for error message text
  
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [messagesToSend, setMessagesToSend] = useState([]);

  useEffect(() => {
    fetchParashot();
  }, []);

  const fetchParashot = async () => {
    try {
        const pars = await Parasha.list('gregorian_date');
        setParashot(pars);

        const today = new Date();
        today.setHours(0,0,0,0);
        const upcomingParasha = pars
          .filter(p => new Date(p.gregorian_date) >= today)
          .sort((a, b) => new Date(a.gregorian_date) - new Date(b.gregorian_date))[0];

        if (upcomingParasha) {
          setSelectedParashaId(upcomingParasha.id);
          setCurrentParasha(upcomingParasha);
        }
    } catch (error) {
        console.error("Failed to fetch parashot:", error);
        setShowError(true);
        setErrorMessage("שגיאה בטעינת הפרשות: " + error.message);
    }
  };

  const handleParashaSelect = (id) => {
    setSelectedParashaId(id);
    setCurrentParasha(parashot.find(p => p.id === id));
    setShowError(false); // Clear error when new parasha is selected
    setErrorMessage('');
  };
  
  const handleLinkChange = (plan, value) => {
      const key = planKeys[plan];
      setCurrentParasha(prev => ({...prev, [key]: value}));
      setShowSuccess(false); // Clear success when link is changed
      setShowError(false); // Clear error when link is changed
      setErrorMessage('');
  };

  const saveParashaLinks = async () => {
    if (!currentParasha) {
        setShowError(true);
        setErrorMessage("יש לבחור פרשה כדי לשמור לינקים.");
        return;
    }
    setIsSaving(true);
    setShowSuccess(false); // Reset success state
    setShowError(false); // Reset error state
    setErrorMessage('');

    try {
        await Parasha.update(currentParasha.id, {
            link_boy: currentParasha.link_boy || null,
            link_girl: currentParasha.link_girl || null,
            link_adult: currentParasha.link_adult || null
        });
        setParashot(parashot.map(p => p.id === currentParasha.id ? currentParasha : p));
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);
    } catch(e) {
        console.error(e);
        setShowError(true);
        setErrorMessage("שגיאה בשמירת הלינקים: " + (e.message || e.toString()));
    } finally {
        setIsSaving(false);
    }
  };

  const prepareMessages = async () => {
    if (!currentParasha) {
      setShowError(true);
      setErrorMessage("יש לבחור פרשה כדי להכין הודעות.");
      return;
    }

    setShowError(false); // Reset error state
    setErrorMessage('');

    try {
      // Fetch all subscribers to prepare messages
      const allSubscribers = await Subscriber.list();
      const messages = allSubscribers.map(sub => {
        const normalizedPlan = normalizePlan(sub.plan);
        const linkKey = planKeys[normalizedPlan];
        const link = currentParasha[linkKey];
        if (!link) return null; // Skip if no link for this plan

        let contact = sub.phone || sub.email;
        if (!contact) return null; // Skip if no contact info
        
        let channel = sub.phone ? 'ווטסאפ/סמס' : 'דוא״ל';

        return {
          id: sub.id, // Ensure a unique key for message rendering
          name: sub.name, // Add name for better Excel export
          plan: normalizedPlan, // Add normalized plan for better Excel export
          contact,
          channel,
          message: `פרשת ${currentParasha.name_he} למסלול ${normalizedPlan}\nלצפייה בתוכן לחץ כאן: ${link}`
        };
      }).filter(Boolean); // Remove null entries
      
      setMessagesToSend(messages);
      setShowSendDialog(true);
    } catch (e) {
        console.error("Failed to prepare messages:", e);
        setShowError(true);
        setErrorMessage("שגיאה בהכנת ההודעות: " + (e.message || e.toString()));
    }
  };
  
  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const exportMessagesToCSV = () => {
    if (messagesToSend.length === 0) {
      setShowError(true);
      setErrorMessage("אין הודעות להורדה. אנא הכן הודעות קודם.");
      return;
    }

    setShowError(false);
    setErrorMessage('');

    const headers = ["שם המנוי", "מסלול", "ערוץ", "פרטי התקשרות", "הודעה"];
    const rows = messagesToSend.map(m => [
      m.name,
      m.plan,
      m.channel,
      m.contact,
      m.message.replace(/\n/g, ' ') // Replace newlines for single-cell CSV
    ]);

    let csvContent = headers.map(h => `"${h}"`).join(',') + '\n';
    rows.forEach(row => {
      csvContent += row.map(field => `"${field}"`).join(',') + '\n';
    });

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' }); // Add BOM for UTF-8 in Excel
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `messages_${currentParasha.name_he || 'unknown'}_${format(new Date(), 'yyyyMMdd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const MessageGroup = ({ channel, messages }) => {
    const [copied, setCopied] = useState(false);
    if (messages.length === 0) return null;

    const handleCopy = () => {
      const textToCopy = messages.map(m => `אל: ${m.contact}\nהודעה: ${m.message}`).join('\n\n');
      copyToClipboard(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <h4 className="font-bold text-lg">ערוץ: {channel} ({messages.length} הודעות)</h4>
          <Button variant="outline" size="sm" onClick={handleCopy} className="bg-[var(--btn)] border-[var(--line)] text-[var(--text)] hover:bg-[var(--btn-h)]">
            {copied ? <ClipboardCheck className="w-4 h-4 ml-2" /> : <Clipboard className="w-4 h-4 ml-2" />}
            העתק הכל
          </Button>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto p-2 bg-gray-50 rounded-md">
          {messages.map(m => (
            <div key={m.id} className="text-sm p-2 bg-white rounded border border-gray-200">
              <p className="font-semibold">אל: {m.contact}</p>
              <p className="whitespace-pre-wrap">{m.message}</p>
            </div>
          ))}
        </div>
      </div>
    );
  };
  
  return (
    <div className="space-y-8">
      {/* Send Message Card */}
      <Card className="bg-[var(--panel)] bg-opacity-30 border-gray-300 text-[var(--text)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl"><Send /> שליחת הודעה שבועית</CardTitle>
          <CardDescription className="text-[var(--muted)]">מלאו את הפרטים כדי להכין את ההודעות לשליחה לכלל המנויים.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="font-medium mb-2 block">פרשת השבוע</label>
            <Select value={selectedParashaId} onValueChange={handleParashaSelect}>
              <SelectTrigger className="bg-white/50 border-gray-300">
                <div className="flex items-center justify-center gap-2 w-full">
                  <CalendarDays className="w-4 h-4 text-[var(--muted)]" />
                  <SelectValue placeholder="בחירת פרשה..." />
                </div>
              </SelectTrigger>
              <SelectContent className="bg-white border-gray-300 text-[var(--text)] max-h-72">
                {parashot.map(p => (
                  <SelectItem key={p.id} value={p.id} className="justify-center">
                    <div className="flex flex-col gap-1 text-center w-full">
                      <span className="font-medium">{p.name_he}</span>
                      <div className="text-sm text-[var(--muted)] flex justify-center gap-3">
                        <span>{p.hebrew_date}</span>
                        <span>•</span>
                        <span>{format(new Date(p.gregorian_date), 'd/M/yyyy')}</span>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {currentParasha && (
            <div className="grid md:grid-cols-3 gap-4">
              {Object.keys(planKeys).map(plan => (
                <div key={plan}>
                  <label className="font-medium mb-2 block">לינק למסלול {plan}</label>
                  <Input value={currentParasha[planKeys[plan]] || ''} onChange={e => handleLinkChange(plan, e.target.value)} placeholder="https://..." className="bg-white/50 border-gray-300" />
                </div>
              ))}
            </div>
          )}
          {showSuccess && (
            <Alert className="bg-green-100 border-green-200 text-green-700 p-2 flex items-center">
              <CheckCircle className="h-4 w-4 ml-2" /> הלינקים נשמרו בהצלחה!
            </Alert>
          )}
          {showError && (
            <Alert className="bg-red-100 border-red-200 text-red-700 p-2 flex items-center">
              <AlertTriangle className="h-4 w-4 ml-2" /> {errorMessage}
            </Alert>
          )}
        </CardContent>
        <CardContent className="pt-0">
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
             <Button onClick={prepareMessages} className="bg-green-100 hover:bg-green-200 text-green-700 border border-green-200 shadow-sm flex items-center justify-center">
              <Send className="ml-2 h-4 w-4"/>
              הכן הודעות לשליחה
            </Button>
            <Button onClick={saveParashaLinks} disabled={isSaving} className="bg-green-100 hover:bg-green-200 text-green-700 border border-green-200 shadow-sm flex items-center justify-center">
                <Save className="ml-2 h-4 w-4"/> 
                {isSaving ? 'שומר...' : 'שמור לינקים לפרשה'}
            </Button>
            <Button onClick={exportMessagesToCSV} disabled={messagesToSend.length === 0} className="bg-blue-100 hover:bg-blue-200 text-blue-700 border border-blue-200 shadow-sm flex items-center justify-center">
              <Download className="ml-2 h-4 w-4" />
              הורד לאקסל
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent className="max-w-2xl bg-white border-gray-300 text-[var(--text)]" dir="rtl">
          <DialogHeader>
            <DialogTitle>הודעות מוכנות לשליחה</DialogTitle>
            <DialogDescription className="text-gray-500">
              המערכת הכינה את ההודעות לפי ערוץ. ניתן להעתיק את התוכן לשימוש במערכת דיוור חיצונית.
            </DialogDescription>
          </DialogHeader>
          <div>
            <MessageGroup channel="ווטסאפ/סמס" messages={messagesToSend.filter(m => m.channel === 'ווטסאפ/סמס')} />
            <MessageGroup channel="דוא״ל" messages={messagesToSend.filter(m => m.channel === 'דוא״ל')} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSendDialog(false)} className="bg-transparent border-gray-300 hover:bg-gray-100">סגור</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
