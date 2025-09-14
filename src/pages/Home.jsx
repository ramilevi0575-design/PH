
import React, { useState } from 'react';
import { Subscriber } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const DEFAULT_TIMES = { "ילד":"18:00", "ילדה":"19:00", "מבוגר/ת":"20:00" };

export default function HomePage() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    plan: '',
    day: 'חמישי',
    time: '',
    region: 'ישראל',
    consent: false,
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handlePlanChange = (plan) => {
    setFormData(prev => ({
      ...prev,
      plan,
      time: DEFAULT_TIMES[plan] || '20:00'
    }));
  };

  const handleInputChange = (field, value) => {
    // עיבוד מיוחד עבור טלפון - רק מספרים
    if (field === 'phone') {
      // מאפשר רק מספרים
      const cleanValue = value.replace(/[^\d]/g, '');
      setFormData(prev => ({ ...prev, [field]: cleanValue }));
      return;
    }
    
    // עיבוד מיוחד עבור דוא״ל - מניעת עברית
    if (field === 'email') {
      // מניעת תווי עברית ותווים לא תקינים לדוא״ל
      const validEmailChars = /^[a-zA-Z0-9@._-]*$/;
      if (!validEmailChars.test(value)) {
        return; // לא מעדכן אם יש תווים לא תקינים
      }
    }
    
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // בדיקת שדות חובה כולל אישור קבלת הודעות
    if (!formData.plan || !formData.firstName.trim() || !formData.lastName.trim() || !formData.phone.trim() || !formData.email.trim() || !formData.time || !formData.region) {
      setError('נא למלא את כל שדות החובה.');
      return;
    }

    // בדיקה מיוחדת לאישור קבלת הודעות
    if (!formData.consent) {
      setError('נא לאשר קבלת הודעות והצטרפות למאגר.');
      return;
    }
    
    // בדיקת הגבלת שעה ביום שישי
    if (formData.day === 'שישי' && formData.time > '15:00') {
      setError('לא ניתן לקבוע שליחה לאחר השעה 15:00 ביום שישי.');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const fullName = `${formData.firstName} ${formData.lastName}`;
      await Subscriber.create({
        name: fullName,
        phone: formData.phone,
        email: formData.email,
        plan: formData.plan,
        day: formData.day,
        time: formData.time,
        region: formData.region,
        consent: formData.consent,
        date: new Date().toISOString() // הוספת תאריך נוכחי
      });
      setIsSubmitted(true);
    } catch (err) {
      console.error(err);
      setError('אירעה שגיאה. נסו שוב מאוחר יותר.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center text-center max-w-2xl mx-auto h-full p-4">
        <p className="text-2xl text-[var(--text)] font-medium">
          ההרשמה הושלמה בהצלחה!
          <br />
          תודה שהצטרפת, נתחיל לעדכן אותך החל מהשבוע הקרוב.
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <Card className="bg-[var(--panel)] bg-opacity-30 border-gray-300 text-[var(--text)] shadow-lg">
        <CardHeader>
          <div className="space-y-1">
            <h2 className="font-semibold text-lg text-[var(--text)]">הרשמה לקבלת פרשת השבוע</h2>
            <p className="text-sm text-[var(--muted)]">בחרו מסלול ומלאו את הפרטים כדי להצטרף.</p>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="font-medium mb-2 block">קורא/ת הפרשה:</label>
              <div className="grid grid-cols-3 gap-3">
                {['ילד', 'ילדה', 'מבוגר/ת'].map(plan => (
                  <Button
                    key={plan}
                    type="button"
                    variant={formData.plan === plan ? 'default' : 'outline'}
                    onClick={() => handlePlanChange(plan)}
                    className={`${formData.plan === plan 
                        ? 'bg-[var(--accent)] text-[var(--accent-text)] hover:bg-[var(--accent)]/90' 
                        : 'bg-transparent border-gray-300 hover:bg-[var(--btn-h)]'
                    }`}
                  >
                    {plan}
                  </Button>
                ))}
              </div>
            </div>

            {formData.plan && <p className="text-[var(--muted)]">מסלול נבחר: <span className="font-bold text-[var(--text)]">{formData.plan}</span></p>}

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="font-medium mb-2 block">שם</label>
                <Input id="firstName" value={formData.firstName} onChange={e => handleInputChange('firstName', e.target.value)} className="bg-white/50 border-gray-300 text-center" />
              </div>
              <div>
                <label htmlFor="lastName" className="font-medium mb-2 block">שם משפחה</label>
                <Input id="lastName" value={formData.lastName} onChange={e => handleInputChange('lastName', e.target.value)} className="bg-white/50 border-gray-300 text-center" />
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="phone" className="font-medium mb-2 block">טלפון</label>
                <Input 
                  id="phone" 
                  type="tel" 
                  value={formData.phone} 
                  onChange={e => handleInputChange('phone', e.target.value)} 
                  className="bg-white/50 border-gray-300 text-center" 
                  placeholder="0501234567 (מספרים בלבד)"
                  inputMode="numeric"
                />
              </div>
              <div>
                <label htmlFor="email" className="font-medium mb-2 block">דוא״ל</label>
                <Input 
                  id="email" 
                  type="email" 
                  value={formData.email} 
                  onChange={e => handleInputChange('email', e.target.value)} 
                  className="bg-white/50 border-gray-300 text-center" 
                  placeholder="example@mail.com"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
               <div>
                  <label htmlFor="day" className="font-medium mb-2 block">יום שליחה</label>
                  <Select value={formData.day} onValueChange={value => handleInputChange('day', value)}>
                    <SelectTrigger className="bg-white/50 border-gray-300">
                      <div className="w-full text-center">
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-white border-gray-300 text-[var(--text)]">
                       {['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'].map(d => 
                         <SelectItem key={d} value={d} className="justify-center text-center">{d}</SelectItem>
                       )}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="time" className="font-medium mb-2 block">שעת שליחה</label>
                  <div className="relative">
                    <Input 
                      id="time" 
                      type="time" 
                      value={formData.time} 
                      onChange={e => handleInputChange('time', e.target.value)} 
                      className="bg-white/50 border-gray-300 text-center" 
                    />
                  </div>
                </div>
               <div>
                  <label htmlFor="region" className="font-medium mb-2 block">מיקום</label>
                  <Select value={formData.region} onValueChange={value => handleInputChange('region', value)}>
                    <SelectTrigger className="bg-white/50 border-gray-300">
                      <div className="w-full text-center">
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-white border-gray-300 text-[var(--text)]">
                      <SelectItem value="ישראל" className="justify-center text-center">ישראל</SelectItem>
                      <SelectItem value="תפוצות" className="justify-center text-center">תפוצות</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
            </div>
            
            <div className="flex items-center space-x-2 space-x-reverse">
              <Checkbox id="consent" checked={formData.consent} onCheckedChange={checked => handleInputChange('consent', checked)} />
              <label htmlFor="consent" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                מאשר/ת קבלת הודעות והצטרפות למאגר
              </label>
            </div>

            {error && (
              <Alert variant="destructive" className="bg-red-50 border-red-200 text-red-700">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <CardFooter className="p-0 pt-4 flex flex-col gap-4">
              <Button 
                type="submit" 
                disabled={isSubmitting} 
                className="w-full md:w-auto bg-green-100 hover:bg-green-200 text-green-700 border border-green-200 shadow-sm"
              >
                {isSubmitting ? 'שולח...' : 'הגש הרשמה'}
              </Button>
              <div className="text-center">
                <Link 
                  to={createPageUrl('Unsubscribe')} 
                  className="text-sm text-[var(--muted)] hover:text-[var(--text)] underline"
                >
                  רוצה להסיר את עצמך מהרשימה? לחץ כאן
                </Link>
              </div>
            </CardFooter>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
