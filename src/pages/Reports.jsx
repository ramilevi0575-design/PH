
import React, { useState, useEffect, useMemo } from 'react';
import { ParashaStats } from '@/api/entities';
import { Parasha } from '@/api/entities';
import { Subscriber } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BarChart3, Users, User, RefreshCw, Download } from 'lucide-react';
import { format } from 'date-fns';

const planColors = {
    'ילד': 'bg-blue-50 border-blue-200',
    'ילדה': 'bg-pink-50 border-pink-200',
    'מבוגרת': 'bg-purple-50 border-purple-200', // Changed key from 'מבוגר/ת' to 'מבוגרת'
    'כללי': 'bg-gray-50 border-gray-200'
};

const planTextColors = {
    'ילד': 'text-blue-800',
    'ילדה': 'text-pink-800',
    'מבוגרת': 'text-purple-800', // Changed key from 'מבוגר/ת' to 'מבוגרת'
    'כללי': 'text-gray-800'
};

const planSubTextColors = {
    'ילד': 'text-blue-600',
    'ילדה': 'text-pink-600',
    'מבוגרת': 'text-purple-600', // Changed key from 'מבוגר/ת' to 'מבוגרת'
    'כללי': 'text-gray-600'
};

export default function ReportsPage() {
  const [stats, setStats] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [subscribersCount, setSubscribersCount] = useState({
      total: 0,
      boy: 0,
      girl: 0,
      adult: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const parashaStats = await ParashaStats.list('-parasha_date');
      setStats(parashaStats);

      const allSubscribers = await Subscriber.list();
      setSubscribersCount({
        total: allSubscribers.length,
        boy: allSubscribers.filter(s => ['ילד', 'ילדים'].includes(s.plan)).length,
        girl: allSubscribers.filter(s => ['ילדה', 'ילדות'].includes(s.plan)).length,
        // The filter for adult plans remains the same to correctly count existing database entries
        adult: allSubscribers.filter(s => ['מבוגר/ת', 'מבוגרים', 'מבוגר'].includes(s.plan)).length,
      });

    } catch (error) {
      console.error("Failed to load reports data:", error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const generateStats = async () => {
    try {
      // קבלת כל הפרשות
      const parashot = await Parasha.list('gregorian_date');
      const subscribers = await Subscriber.list();
      
      // יצירת סטטיסטיקות לכל פרשה
      for (const parasha of parashot) {
        // בדיקה האם כבר קיימות סטטיסטיקות לפרשה זו
        const existingStats = await ParashaStats.filter({parasha_id: parasha.id});
        
        if (existingStats.length === 0) {
          // ספירת הרשמות לפי מסלול (הרשמות עד תאריך הפרשה)
          const parashaDate = new Date(parasha.gregorian_date);
          const subscribersBeforeParasha = subscribers.filter(sub => 
            new Date(sub.created_date) <= parashaDate
          );

          const registrations_boy = subscribersBeforeParasha.filter(sub => ['ילד', 'ילדים'].includes(sub.plan)).length;
          const registrations_girl = subscribersBeforeParasha.filter(sub => ['ילדה', 'ילדות'].includes(sub.plan)).length;
          // The filter for adult plans remains the same to correctly count existing database entries
          const registrations_adult = subscribersBeforeParasha.filter(sub => ['מבוגר/ת', 'מבוגרים', 'מבוגר'].includes(sub.plan)).length;

          await ParashaStats.create({
            parasha_id: parasha.id,
            parasha_name: parasha.name_he,
            parasha_date: parasha.gregorian_date,
            registrations_boy,
            registrations_girl,
            registrations_adult,
            // weekly_joins and unsubscribed_weekly are not calculated here,
            // assuming they are either populated by other means or default to 0/undefined
            // if not present in the ParashaStats model, handled gracefully by || '-' in display
          });
        }
      }
      
      await loadData(); // רענון הנתונים
    } catch (error) {
      console.error("Failed to generate stats:", error);
    }
  };

  const exportToExcel = () => {
    // יצירת נתוני CSV
    const csvData = [];
    
    // כותרות
    csvData.push([
      'פרשה',
      'תאריך',
      'מסלול',
      'הרשמות (מצטבר)',
      'נשלחו',
      'נפתחו',
      '% פתיחה',
      'הצטרפות השבוע',
      'עזיבה השבוע'
    ]);
    
    // נתונים
    formattedStats.forEach(stat => {
      csvData.push([
        stat.parasha_name,
        format(new Date(stat.parasha_date), 'd/M/yyyy'),
        stat.plan,
        stat.registrations,
        stat.sent,
        stat.opened,
        getOpenRate(stat.sent, stat.opened),
        stat.weekly_joins || '-',
        stat.unsubscribed_weekly || '-'
      ]);
    });
    
    // המרה ל-CSV
    const csvContent = csvData.map(row => 
      row.map(field => `"${field}"`).join(',')
    ).join('\n');
    
    // יצירת קובץ להורדה
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `דוח_פרשות_השבוע_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formattedStats = useMemo(() => {
    const all = [];
    stats.forEach(stat => {
        all.push({ ...stat, plan: 'ילד', registrations: stat.registrations_boy, sent: stat.sent_boy, opened: stat.opened_boy });
        all.push({ ...stat, plan: 'ילדה', registrations: stat.registrations_girl, sent: stat.sent_girl, opened: stat.opened_girl });
        all.push({ ...stat, plan: 'מבוגרת', registrations: stat.registrations_adult, sent: stat.sent_adult, opened: stat.opened_adult }); // Changed plan string from 'מבוגר/ת' to 'מבוגרת'
    });
    return all;
  }, [stats]);

  const getOpenRate = (sent, opened) => {
    return sent > 0 ? ((opened / sent) * 100).toFixed(1) + '%' : '0%';
  };

  return (
    <div className="space-y-8">
      {/* כרטיסי סיכום קהלים */}
      <div className="grid md:grid-cols-4 gap-6">
        <Card className={planColors['כללי']}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${planSubTextColors['כללי']} font-medium`}>כלל המנויים</p>
                <p className={`text-3xl font-bold ${planTextColors['כללי']}`}>{subscribersCount.total}</p>
              </div>
              <Users className={`w-8 h-8 ${planTextColors['כללי']}`} />
            </div>
          </CardContent>
        </Card>
        <Card className={planColors['ילד']}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${planSubTextColors['ילד']} font-medium`}>מסלול ילד</p>
                <p className={`text-3xl font-bold ${planTextColors['ילד']}`}>{subscribersCount.boy}</p>
              </div>
              <User className={`w-8 h-8 ${planTextColors['ילד']}`} />
            </div>
          </CardContent>
        </Card>
        <Card className={planColors['ילדה']}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${planSubTextColors['ילדה']} font-medium`}>מסלול ילדה</p>
                <p className={`text-3xl font-bold ${planTextColors['ילדה']}`}>{subscribersCount.girl}</p>
              </div>
              <User className={`w-8 h-8 ${planTextColors['ילדה']}`} />
            </div>
          </CardContent>
        </Card>
        <Card className={planColors['מבוגרת']}> {/* Changed key to 'מבוגרת' */}
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${planSubTextColors['מבוגרת']} font-medium`}>מסלול מבוגרת</p> {/* Changed displayed text from 'מבוגר/ת' to 'מבוגרת' */}
                <p className={`text-3xl font-bold ${planTextColors['מבוגרת']}`}>{subscribersCount.adult}</p>
              </div>
              <User className={`w-8 h-8 ${planTextColors['מבוגרת']}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* טבלת דוחות מפורטת */}
      <Card className="bg-[var(--panel)] bg-opacity-30 border-gray-300 text-[var(--text)]">
        <CardHeader>
          <div className="flex justify-between items-center">
             <div>
                <CardTitle className="flex items-center gap-2 text-2xl">
                    <BarChart3 /> דוחות מפורטים לפי קהל
                </CardTitle>
             </div>
            <div className="flex gap-3">
              <Button 
                onClick={exportToExcel} 
                className="bg-green-100 hover:bg-green-200 text-green-700 border border-green-200 shadow-sm"
              >
                <Download className="ml-2 h-4 w-4" />
                ייצא לאקסל
              </Button>
              <Button 
                onClick={generateStats} 
                className="bg-green-100 hover:bg-green-200 text-green-700 border border-green-200 shadow-sm"
              >
                <RefreshCw className="ml-2 h-4 w-4" />
                יצירת סטטיסטיקות חסרות
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">טוען נתונים...</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-gray-300 bg-gray-50/50">
                    <TableHead className="text-gray-600 font-semibold">פרשה</TableHead>
                    <TableHead className="text-gray-600 font-semibold">תאריך</TableHead>
                    <TableHead className="text-gray-600 font-semibold text-center">מסלול</TableHead>
                    <TableHead className="text-gray-600 font-semibold text-center">הרשמות (מצטבר)</TableHead>
                    <TableHead className="text-gray-600 font-semibold text-center">נשלחו</TableHead>
                    <TableHead className="text-gray-600 font-semibold text-center">נפתחו</TableHead>
                    <TableHead className="text-gray-600 font-semibold text-center">% פתיחה</TableHead>
                    {/* Added new TableHead columns */}
                    <TableHead className="text-gray-600 font-semibold text-center">הצטרפות השבוע</TableHead>
                    <TableHead className="text-gray-600 font-semibold text-center">עזיבה השבוע</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {formattedStats.map((stat, index) => (
                    <TableRow key={index} className="border-b-gray-300">
                      <TableCell className="font-medium">{stat.parasha_name}</TableCell>
                      <TableCell>{format(new Date(stat.parasha_date), 'd/M/yyyy')}</TableCell>
                      <TableCell className="text-center">
                        {/* stat.plan will now be 'מבוגרת', matching the updated planColors keys */}
                        <Badge variant="outline" className={planColors[stat.plan] + ' ' + planTextColors[stat.plan]}>{stat.plan}</Badge>
                      </TableCell>
                      <TableCell className="text-center font-medium">{stat.registrations}</TableCell>
                      <TableCell className="text-center font-medium">{stat.sent}</TableCell>
                      <TableCell className="text-center font-medium">{stat.opened}</TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          className={`${parseFloat(getOpenRate(stat.sent, stat.opened)) > 30 ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}
                        >
                          {getOpenRate(stat.sent, stat.opened)}
                        </Badge>
                      </TableCell>
                      {/* Added new TableCell columns */}
                      <TableCell className="text-center text-green-600 font-medium">
                        {stat.weekly_joins || '-'}
                      </TableCell>
                      <TableCell className="text-center text-red-600 font-medium">
                        {stat.unsubscribed_weekly || '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
