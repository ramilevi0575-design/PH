
import React, { useState } from 'react';
import { Subscriber } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, AlertCircle } from 'lucide-react';

export default function UnsubscribePage() {
    const [contact, setContact] = useState('');
    const [message, setMessage] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setMessage(null);

        if (!contact.trim()) {
            setMessage({ type: 'error', text: 'יש להזין טלפון או דוא״ל.' });
            setIsSubmitting(false);
            return;
        }

        try {
            // Try to find by email first, then by phone
            let subscribers = await Subscriber.filter({ email: contact });
            if (subscribers.length === 0) {
                subscribers = await Subscriber.filter({ phone: contact });
            }

            if (subscribers.length > 0) {
                for (const sub of subscribers) {
                    await Subscriber.delete(sub.id);
                }
                setMessage({ type: 'success', text: 'הוסרת בהצלחה מהרשימה.' });
                setContact('');
            } else {
                setMessage({ type: 'error', text: 'לא נמצא נרשם עם הפרטים שהוזנו.' });
            }
        } catch (err) {
            console.error(err);
            setMessage({ type: 'error', text: 'אירעה שגיאה. נסו שוב מאוחר יותר.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-xl mx-auto">
            <Card className="bg-[var(--panel)] bg-opacity-30 border-gray-300 text-[var(--text)] shadow-lg">
                <CardHeader>
                    <CardTitle>הסרה מרשימת התפוצה</CardTitle>
                    <CardDescription className="text-gray-600">
                        כדי להסיר את עצמך מהמאגר, אנא הזן את מספר הטלפון או כתובת הדוא״ל שבאמצעותם נרשמת.
                        <br/>
                        <small className="text-gray-500">יש להזין את הפרטים בדיוק כפי שהוזנו בעת ההרשמה.</small>
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="contact" className="font-medium mb-2 block">טלפון או דוא״ל</label>
                            <Input
                                id="contact"
                                value={contact}
                                onChange={e => setContact(e.target.value)}
                                className="bg-white/50 border-gray-300"
                                placeholder="0501234567 או example@mail.com"
                            />
                        </div>

                        {message && (
                            <Alert variant={message.type === 'success' ? 'default' : 'destructive'} className={message.type === 'success' ? 'bg-green-100 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}>
                                {message.type === 'success' ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                                <AlertDescription>{message.text}</AlertDescription>
                            </Alert>
                        )}
                        
                        <CardFooter className="p-0 pt-4">
                           <Button 
                             type="submit" 
                             disabled={isSubmitting} 
                             className="w-full md:w-auto bg-red-100 hover:bg-red-200 text-red-700 border border-red-200 shadow-sm"
                           >
                                {isSubmitting ? 'מסיר...' : 'הסר אותי מהרשימה'}
                            </Button>
                        </CardFooter>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
