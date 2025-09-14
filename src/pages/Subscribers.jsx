
import React, { useState, useEffect } from 'react';
import { Subscriber } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Filter, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState([]);
  const [filteredSubscribers, setFilteredSubscribers] = useState([]);
  const [filters, setFilters] = useState({ plan: 'all', day: 'all' });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
        const subs = await Subscriber.list('-created_date');
        setSubscribers(subs);
        setFilteredSubscribers(subs);
    } catch (error) {
        console.error("Failed to fetch subscribers:", error);
    } finally {
        setIsLoading(false);
    }
  };
  
  useEffect(() => {
    let filtered = subscribers;
    if (filters.plan !== 'all') {
      const planFilter = filters.plan;
      filtered = filtered.filter(s => {
          if (planFilter === 'ילד') return ['ילד', 'ילדים'].includes(s.plan);
          if (planFilter === 'ילדה') return ['ילדה', 'ילדות'].includes(s.plan);
          if (planFilter === 'מבוגר/ת') return ['מבוגר/ת', 'מבוגרים', 'מבוגר'].includes(s.plan);
          return s.plan === planFilter;
      });
    }
    if (filters.day !== 'all') {
      filtered = filtered.filter(s => s.day === filters.day);
    }
    setFilteredSubscribers(filtered);
  }, [filters, subscribers]);

  const handleDelete = async (id) => {
    if (window.confirm('האם למחוק את הרשומה?')) {
      await Subscriber.delete(id);
      fetchData(); // Reload data after delete
    }
  }

  const normalizePlan = (plan) => {
    if (['ילד', 'ילדים'].includes(plan)) return 'ילד';
    if (['ילדה', 'ילדות'].includes(plan)) return 'ילדה';
    if (['מבוגר/ת', 'מבוגרים', 'מבוגר'].includes(plan)) return 'מבוגר/ת';
    return plan;
  }

  return (
      <Card className="bg-[var(--panel)] bg-opacity-30 border-gray-300 text-[var(--text)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl"><Users/> רשימת נרשמים ({filteredSubscribers.length})</CardTitle>
          <CardDescription className="text-[var(--muted)]">כל המשתמשים שנרשמו למערכת. ניתן לסנן ולמחוק רשומות.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-4">
            <Filter className="w-5 h-5 text-[var(--muted)]" />
            <div className="w-48">
              <Select value={filters.plan} onValueChange={v => setFilters(f => ({...f, plan: v}))}>
                <SelectTrigger className="bg-white/50 border-gray-300"><SelectValue placeholder="סינון לפי מסלול" /></SelectTrigger>
                <SelectContent className="bg-white border-gray-300 text-[var(--text)]">
                  <SelectItem value="all">כל המסלולים</SelectItem>
                  {['ילד', 'ילדה', 'מבוגר/ת'].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <Select value={filters.day} onValueChange={v => setFilters(f => ({...f, day: v}))}>
                <SelectTrigger className="bg-white/50 border-gray-300"><SelectValue placeholder="סינון לפי יום" /></SelectTrigger>
                <SelectContent className="bg-white border-gray-300 text-[var(--text)]">
                  <SelectItem value="all">כל הימים</SelectItem>
                  {['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'].map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="border border-gray-300 rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="border-b-gray-300 bg-gray-50/50 hover:bg-gray-50/50">
                  <TableHead className="text-gray-600 font-semibold">שם</TableHead>
                  <TableHead className="text-gray-600 font-semibold">טלפון</TableHead>
                  <TableHead className="text-gray-600 font-semibold">דוא״ל</TableHead>
                  <TableHead className="text-gray-600 font-semibold">מסלול</TableHead>
                  <TableHead className="text-gray-600 font-semibold">יום</TableHead>
                  <TableHead className="text-gray-600 font-semibold">שעה</TableHead>
                  <TableHead className="text-gray-600 font-semibold">פעולות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan="7" className="text-center py-8">טוען נתונים...</TableCell></TableRow>
                ) : filteredSubscribers.map(sub => (
                  <TableRow key={sub.id} className="border-b-gray-300">
                    <TableCell className="font-medium">{sub.name}</TableCell>
                    <TableCell>{sub.phone}</TableCell>
                    <TableCell>{sub.email}</TableCell>
                    <TableCell><Badge variant="outline" className="border-gray-300 text-gray-600 bg-white">{normalizePlan(sub.plan)}</Badge></TableCell>
                    <TableCell>{sub.day}</TableCell>
                    <TableCell>{sub.time}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(sub.id)}>
                        <Trash2 className="w-4 h-4 text-[var(--danger)]" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
  );
}
