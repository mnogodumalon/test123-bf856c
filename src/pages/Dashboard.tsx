import { useState, useEffect } from 'react';
import { format, subDays, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';
import { de } from 'date-fns/locale';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import type { Workout, Ernaehrung, WorkoutLog, Ziel, Koerperdaten, Uebung } from '@/types/gym';
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Utensils,
  Target,
  Calendar,
  Dumbbell,
  Plus,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

// Types for dashboard state
interface DashboardData {
  workouts: Workout[];
  ernaehrung: Ernaehrung[];
  workoutLogs: WorkoutLog[];
  ziele: Ziel[];
  koerperdaten: Koerperdaten[];
  uebungen: Uebung[];
}

interface QuickAddWorkoutForm {
  datum: string;
  typ: Workout['fields']['typ'];
  dauer_minuten: string;
  stimmung: Workout['fields']['stimmung'];
  rest_day: boolean;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF6B9D'];

const MUSKELGRUPPE_LABELS = {
  brust: 'Brust',
  ruecken: 'Rücken',
  beine: 'Beine',
  schultern: 'Schultern',
  bizeps: 'Bizeps',
  trizeps: 'Trizeps',
  bauch: 'Bauch',
  ganzkoerper: 'Ganzkörper',
};

const WORKOUT_TYP_LABELS = {
  push: 'Push',
  pull: 'Pull',
  beine: 'Beine',
  ganzkoerper: 'Ganzkörper',
  oberkoerper: 'Oberkörper',
  unterkoerper: 'Unterkörper',
  cardio: 'Cardio',
  sonstiges: 'Sonstiges',
};

const STIMMUNG_LABELS = {
  schlecht: 'Schlecht',
  okay: 'Okay',
  gut: 'Gut',
  brutal: 'Brutal',
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const today = format(new Date(), 'yyyy-MM-dd');

  const [quickAddForm, setQuickAddForm] = useState<QuickAddWorkoutForm>({
    datum: today,
    typ: 'push',
    dauer_minuten: '60',
    stimmung: 'gut',
    rest_day: false,
  });

  // Load all data on mount
  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    try {
      setLoading(true);
      setError(null);

      const [workouts, ernaehrung, workoutLogs, ziele, koerperdaten, uebungen] = await Promise.all([
        LivingAppsService.getWorkouts(),
        LivingAppsService.getErnaehrung(),
        LivingAppsService.getWorkoutLogs(),
        LivingAppsService.getZiele(),
        LivingAppsService.getKoerperdaten(),
        LivingAppsService.getUebungen(),
      ]);

      setData({
        workouts,
        ernaehrung,
        workoutLogs,
        ziele,
        koerperdaten,
        uebungen,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickAddWorkout() {
    if (!quickAddForm.dauer_minuten || parseInt(quickAddForm.dauer_minuten) <= 0) {
      alert('Bitte gib eine gültige Dauer ein');
      return;
    }

    setIsSubmitting(true);

    try {
      await LivingAppsService.createWorkout({
        datum: quickAddForm.datum,
        typ: quickAddForm.typ,
        dauer_minuten: parseInt(quickAddForm.dauer_minuten),
        stimmung: quickAddForm.stimmung,
        rest_day: quickAddForm.rest_day,
      });

      // Reload data and close dialog
      await loadDashboardData();
      setIsQuickAddOpen(false);

      // Reset form
      setQuickAddForm({
        datum: today,
        typ: 'push',
        dauer_minuten: '60',
        stimmung: 'gut',
        rest_day: false,
      });
    } catch (err) {
      alert('Fehler beim Erstellen des Workouts: ' + (err instanceof Error ? err.message : 'Unbekannter Fehler'));
    } finally {
      setIsSubmitting(false);
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-blue-600" />
          <p className="text-slate-600 text-lg">Lade Dashboard-Daten...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
        <Card className="w-full max-w-md border-red-200">
          <CardHeader>
            <div className="flex items-center gap-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
              <CardTitle className="text-red-900">Fehler beim Laden</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-slate-700">{error || 'Daten konnten nicht geladen werden'}</p>
            <Button onClick={loadDashboardData} className="w-full">
              Erneut versuchen
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calculate statistics
  const activeZiel = data.ziele.find((z) => z.fields.status === 'aktiv');

  // Last 7 days workouts
  const last7Days = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end: new Date(),
  });

  const workoutsLast7Days = data.workouts.filter((w) => {
    const workoutDate = new Date(w.fields.datum);
    return workoutDate >= subDays(new Date(), 6);
  });

  // This week's workouts
  const thisWeekStart = startOfWeek(new Date(), { locale: de });
  const thisWeekEnd = endOfWeek(new Date(), { locale: de });
  const workoutsThisWeek = data.workouts.filter((w) => {
    const workoutDate = new Date(w.fields.datum);
    return workoutDate >= thisWeekStart && workoutDate <= thisWeekEnd;
  });

  // Today's nutrition
  const todaysErnaehrung = data.ernaehrung.filter((e) => e.fields.datum === today);
  const todayKalorien = todaysErnaehrung.reduce((sum, e) => sum + (e.fields.kalorien || 0), 0);
  const todayProtein = todaysErnaehrung.reduce((sum, e) => sum + (e.fields.protein || 0), 0);
  const todayCarbs = todaysErnaehrung.reduce((sum, e) => sum + (e.fields.carbs || 0), 0);
  const todayFett = todaysErnaehrung.reduce((sum, e) => sum + (e.fields.fett || 0), 0);

  // Latest body data
  const sortedKoerperdaten = [...data.koerperdaten].sort(
    (a, b) => new Date(b.fields.datum).getTime() - new Date(a.fields.datum).getTime()
  );
  const latestKoerperdaten = sortedKoerperdaten[0];
  const previousKoerperdaten = sortedKoerperdaten[1];

  const gewichtTrend =
    latestKoerperdaten && previousKoerperdaten
      ? (latestKoerperdaten.fields.gewicht_kg || 0) - (previousKoerperdaten.fields.gewicht_kg || 0)
      : null;

  // Workout logs by exercise (for top exercises)
  const logsByUebung: { [uebungId: string]: WorkoutLog[] } = {};
  data.workoutLogs.forEach((log) => {
    const uebungId = extractRecordId(log.fields.uebung);
    if (!uebungId) return;
    if (!logsByUebung[uebungId]) {
      logsByUebung[uebungId] = [];
    }
    logsByUebung[uebungId].push(log);
  });

  const topExercises = Object.entries(logsByUebung)
    .map(([uebungId, logs]) => {
      const uebung = data.uebungen.find((u) => u.record_id === uebungId);
      const totalSets = logs.length;
      const totalVolume = logs.reduce((sum, log) => sum + (log.fields.gewicht || 0) * (log.fields.wiederholungen || 0), 0);
      return {
        uebungId,
        name: uebung?.fields.name || 'Unbekannt',
        muskelgruppe: uebung?.fields.muskelgruppe,
        totalSets,
        totalVolume,
      };
    })
    .sort((a, b) => b.totalVolume - a.totalVolume)
    .slice(0, 5);

  // Chart data: Weight progress (last 30 days)
  const last30Days = data.koerperdaten
    .filter((k) => {
      const date = new Date(k.fields.datum);
      return date >= subDays(new Date(), 30);
    })
    .sort((a, b) => new Date(a.fields.datum).getTime() - new Date(b.fields.datum).getTime())
    .map((k) => ({
      datum: format(new Date(k.fields.datum), 'dd.MM', { locale: de }),
      gewicht: k.fields.gewicht_kg || 0,
      kfa: k.fields.kfa_geschaetzt || 0,
    }));

  // Chart data: Nutrition last 7 days
  const nutritionLast7Days = last7Days.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    const dayEntries = data.ernaehrung.filter((e) => e.fields.datum === dayStr);
    return {
      datum: format(day, 'EEE', { locale: de }),
      kalorien: dayEntries.reduce((sum, e) => sum + (e.fields.kalorien || 0), 0),
      protein: dayEntries.reduce((sum, e) => sum + (e.fields.protein || 0), 0),
    };
  });

  // Chart data: Workout duration last 7 days
  const workoutDurationLast7Days = last7Days.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    const dayWorkouts = data.workouts.filter((w) => w.fields.datum === dayStr && !w.fields.rest_day);
    return {
      datum: format(day, 'EEE', { locale: de }),
      dauer: dayWorkouts.reduce((sum, w) => sum + (w.fields.dauer_minuten || 0), 0),
    };
  });

  // Chart data: Workout types distribution
  const workoutTypeDistribution = Object.entries(
    data.workouts
      .filter((w) => !w.fields.rest_day)
      .reduce((acc, w) => {
        acc[w.fields.typ] = (acc[w.fields.typ] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
  ).map(([typ, count]) => ({
    name: WORKOUT_TYP_LABELS[typ as keyof typeof WORKOUT_TYP_LABELS] || typ,
    value: count,
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      {/* Header */}
      <div className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
                <Dumbbell className="h-8 w-8 text-blue-600" />
                Fitness & Ernährungs-Tracker
              </h1>
              <p className="text-slate-600 mt-1">Dein persönliches Dashboard</p>
            </div>

            {/* Quick Add Workout Dialog */}
            <Dialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="gap-2">
                  <Plus className="h-5 w-5" />
                  Workout hinzufügen
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Neues Workout</DialogTitle>
                  <DialogDescription>Füge schnell ein neues Workout hinzu</DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="datum">Datum</Label>
                    <Input
                      id="datum"
                      type="date"
                      value={quickAddForm.datum}
                      onChange={(e) => setQuickAddForm({ ...quickAddForm, datum: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="typ">Trainingstyp</Label>
                    <Select
                      value={quickAddForm.typ}
                      onValueChange={(value) =>
                        setQuickAddForm({ ...quickAddForm, typ: value as Workout['fields']['typ'] })
                      }
                    >
                      <SelectTrigger id="typ">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(WORKOUT_TYP_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dauer">Dauer (Minuten)</Label>
                    <Input
                      id="dauer"
                      type="number"
                      min="1"
                      value={quickAddForm.dauer_minuten}
                      onChange={(e) => setQuickAddForm({ ...quickAddForm, dauer_minuten: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="stimmung">Stimmung</Label>
                    <Select
                      value={quickAddForm.stimmung}
                      onValueChange={(value) =>
                        setQuickAddForm({ ...quickAddForm, stimmung: value as Workout['fields']['stimmung'] })
                      }
                    >
                      <SelectTrigger id="stimmung">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STIMMUNG_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsQuickAddOpen(false)} disabled={isSubmitting}>
                    Abbrechen
                  </Button>
                  <Button onClick={handleQuickAddWorkout} disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Wird erstellt...
                      </>
                    ) : (
                      'Workout erstellen'
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* KPI Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Workouts this week */}
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Workouts diese Woche
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-bold text-slate-900">{workoutsThisWeek.length}</div>
                {activeZiel?.fields.trainingstage_pro_woche && (
                  <div className="text-sm text-slate-500">/ {activeZiel.fields.trainingstage_pro_woche} Ziel</div>
                )}
              </div>
              {activeZiel?.fields.trainingstage_pro_woche && (
                <div className="mt-2">
                  {workoutsThisWeek.length >= activeZiel.fields.trainingstage_pro_woche ? (
                    <Badge className="bg-green-500">Ziel erreicht!</Badge>
                  ) : (
                    <Badge variant="outline" className="border-blue-500 text-blue-700">
                      {activeZiel.fields.trainingstage_pro_woche - workoutsThisWeek.length} fehlen noch
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Today's calories */}
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <Utensils className="h-4 w-4" />
                Kalorien heute
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-bold text-slate-900">{Math.round(todayKalorien)}</div>
                {activeZiel?.fields.taeglich_kalorien && (
                  <div className="text-sm text-slate-500">/ {activeZiel.fields.taeglich_kalorien} kcal</div>
                )}
              </div>
              {activeZiel?.fields.taeglich_kalorien && (
                <div className="mt-2">
                  <div className="flex items-center gap-2 text-sm">
                    <div
                      className="h-2 flex-1 bg-slate-200 rounded-full overflow-hidden"
                      style={{ maxWidth: '100%' }}
                    >
                      <div
                        className="h-full bg-green-500 transition-all"
                        style={{
                          width: `${Math.min((todayKalorien / activeZiel.fields.taeglich_kalorien) * 100, 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-600 font-medium">
                      {Math.round((todayKalorien / activeZiel.fields.taeglich_kalorien) * 100)}%
                    </span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Protein today */}
          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <Target className="h-4 w-4" />
                Protein heute
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-bold text-slate-900">{Math.round(todayProtein)}</div>
                {activeZiel?.fields.taeglich_protein && (
                  <div className="text-sm text-slate-500">/ {activeZiel.fields.taeglich_protein}g</div>
                )}
              </div>
              {activeZiel?.fields.taeglich_protein && (
                <div className="mt-2">
                  {todayProtein >= activeZiel.fields.taeglich_protein ? (
                    <Badge className="bg-green-500">Ziel erreicht!</Badge>
                  ) : (
                    <Badge variant="outline" className="border-amber-500 text-amber-700">
                      {activeZiel.fields.taeglich_protein - Math.round(todayProtein)}g fehlen noch
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Current weight */}
          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-white">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Aktuelles Gewicht
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                {latestKoerperdaten?.fields.gewicht_kg ? (
                  <>
                    <div className="text-3xl font-bold text-slate-900">
                      {latestKoerperdaten.fields.gewicht_kg.toFixed(1)}
                    </div>
                    <div className="text-sm text-slate-500">kg</div>
                  </>
                ) : (
                  <div className="text-lg text-slate-400">Keine Daten</div>
                )}
              </div>
              {gewichtTrend !== null && (
                <div className="mt-2 flex items-center gap-1">
                  {gewichtTrend > 0 ? (
                    <>
                      <TrendingUp className="h-4 w-4 text-red-500" />
                      <span className="text-sm text-red-700">+{gewichtTrend.toFixed(1)} kg</span>
                    </>
                  ) : gewichtTrend < 0 ? (
                    <>
                      <TrendingDown className="h-4 w-4 text-green-500" />
                      <span className="text-sm text-green-700">{gewichtTrend.toFixed(1)} kg</span>
                    </>
                  ) : (
                    <span className="text-sm text-slate-500">Keine Änderung</span>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <Tabs defaultValue="gewicht" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4">
            <TabsTrigger value="gewicht">Gewicht</TabsTrigger>
            <TabsTrigger value="ernaehrung">Ernährung</TabsTrigger>
            <TabsTrigger value="workouts">Workouts</TabsTrigger>
            <TabsTrigger value="uebersicht">Übersicht</TabsTrigger>
          </TabsList>

          {/* Weight Chart */}
          <TabsContent value="gewicht">
            <Card>
              <CardHeader>
                <CardTitle>Gewichtsverlauf (30 Tage)</CardTitle>
                <CardDescription>Deine Gewichts- und Körperfettentwicklung</CardDescription>
              </CardHeader>
              <CardContent className="h-80">
                {last30Days.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={last30Days}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="datum" />
                      <YAxis yAxisId="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="gewicht"
                        stroke="#8884d8"
                        strokeWidth={2}
                        name="Gewicht (kg)"
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="kfa"
                        stroke="#82ca9d"
                        strokeWidth={2}
                        name="KFA (%)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-400">
                    Keine Körperdaten vorhanden
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Nutrition Chart */}
          <TabsContent value="ernaehrung">
            <Card>
              <CardHeader>
                <CardTitle>Ernährung (7 Tage)</CardTitle>
                <CardDescription>Deine Kalorien- und Proteinaufnahme</CardDescription>
              </CardHeader>
              <CardContent className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={nutritionLast7Days}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="datum" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="kalorien" fill="#10b981" name="Kalorien (kcal)" />
                    <Bar dataKey="protein" fill="#f59e0b" name="Protein (g)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Workouts Chart */}
          <TabsContent value="workouts">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Trainingsdauer (7 Tage)</CardTitle>
                  <CardDescription>Gesamtdauer in Minuten</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={workoutDurationLast7Days}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="datum" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="dauer" fill="#3b82f6" name="Dauer (Min)" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Workout-Typen</CardTitle>
                  <CardDescription>Verteilung deiner Trainingsarten</CardDescription>
                </CardHeader>
                <CardContent className="h-80">
                  {workoutTypeDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={workoutTypeDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {workoutTypeDistribution.map((_entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400">
                      Keine Workout-Daten vorhanden
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Overview Tab */}
          <TabsContent value="uebersicht">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Exercises */}
              <Card>
                <CardHeader>
                  <CardTitle>Top 5 Übungen</CardTitle>
                  <CardDescription>Nach Gesamtvolumen (Gewicht × Wiederholungen)</CardDescription>
                </CardHeader>
                <CardContent>
                  {topExercises.length > 0 ? (
                    <div className="space-y-4">
                      {topExercises.map((exercise, idx) => (
                        <div key={exercise.uebungId} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold">
                              {idx + 1}
                            </div>
                            <div>
                              <div className="font-medium text-slate-900">{exercise.name}</div>
                              {exercise.muskelgruppe && (
                                <div className="text-xs text-slate-500">
                                  {MUSKELGRUPPE_LABELS[exercise.muskelgruppe]}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-slate-900">
                              {(exercise.totalVolume / 1000).toFixed(1)}t
                            </div>
                            <div className="text-xs text-slate-500">{exercise.totalSets} Sätze</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 py-8">Keine Workout-Logs vorhanden</div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Workouts */}
              <Card>
                <CardHeader>
                  <CardTitle>Letzte Workouts</CardTitle>
                  <CardDescription>Deine letzten 5 Trainingseinheiten</CardDescription>
                </CardHeader>
                <CardContent>
                  {workoutsLast7Days.length > 0 ? (
                    <div className="space-y-4">
                      {[...workoutsLast7Days]
                        .sort((a, b) => new Date(b.fields.datum).getTime() - new Date(a.fields.datum).getTime())
                        .slice(0, 5)
                        .map((workout) => (
                          <div key={workout.record_id} className="flex items-center justify-between">
                            <div>
                              <div className="font-medium text-slate-900">
                                {WORKOUT_TYP_LABELS[workout.fields.typ]}
                              </div>
                              <div className="text-sm text-slate-500">
                                {format(new Date(workout.fields.datum), 'dd.MM.yyyy', { locale: de })}
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge variant="outline">{workout.fields.dauer_minuten} Min</Badge>
                              <Badge
                                className={
                                  workout.fields.stimmung === 'brutal'
                                    ? 'bg-green-500'
                                    : workout.fields.stimmung === 'gut'
                                    ? 'bg-blue-500'
                                    : workout.fields.stimmung === 'okay'
                                    ? 'bg-amber-500'
                                    : 'bg-red-500'
                                }
                              >
                                {STIMMUNG_LABELS[workout.fields.stimmung]}
                              </Badge>
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 py-8">Keine Workouts vorhanden</div>
                  )}
                </CardContent>
              </Card>

              {/* Today's Macros */}
              <Card>
                <CardHeader>
                  <CardTitle>Heutige Makros</CardTitle>
                  <CardDescription>Deine Nährstoffverteilung heute</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700">Protein</span>
                        <span className="text-sm font-bold text-slate-900">{Math.round(todayProtein)}g</span>
                      </div>
                      <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-500" style={{ width: '33.3%' }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700">Kohlenhydrate</span>
                        <span className="text-sm font-bold text-slate-900">{Math.round(todayCarbs)}g</span>
                      </div>
                      <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: '33.3%' }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-slate-700">Fett</span>
                        <span className="text-sm font-bold text-slate-900">{Math.round(todayFett)}g</span>
                      </div>
                      <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500" style={{ width: '33.3%' }} />
                      </div>
                    </div>
                    <div className="pt-4 border-t">
                      <div className="flex justify-between">
                        <span className="font-medium text-slate-900">Gesamt</span>
                        <span className="font-bold text-slate-900">{Math.round(todayKalorien)} kcal</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Active Goals */}
              <Card>
                <CardHeader>
                  <CardTitle>Aktive Ziele</CardTitle>
                  <CardDescription>Deine aktuellen Fitness-Ziele</CardDescription>
                </CardHeader>
                <CardContent>
                  {activeZiel ? (
                    <div className="space-y-3">
                      {activeZiel.fields.taeglich_kalorien && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-600">Tägliche Kalorien</span>
                          <Badge variant="outline">{activeZiel.fields.taeglich_kalorien} kcal</Badge>
                        </div>
                      )}
                      {activeZiel.fields.taeglich_protein && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-600">Tägliches Protein</span>
                          <Badge variant="outline">{activeZiel.fields.taeglich_protein}g</Badge>
                        </div>
                      )}
                      {activeZiel.fields.trainingstage_pro_woche && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-600">Trainingstage/Woche</span>
                          <Badge variant="outline">{activeZiel.fields.trainingstage_pro_woche}</Badge>
                        </div>
                      )}
                      {activeZiel.fields.schlaf_ziel_stunden && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-600">Schlafziel</span>
                          <Badge variant="outline">{activeZiel.fields.schlaf_ziel_stunden}h</Badge>
                        </div>
                      )}
                      {activeZiel.fields.notizen && (
                        <div className="pt-3 border-t">
                          <p className="text-sm text-slate-600 italic">{activeZiel.fields.notizen}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 py-8">Kein aktives Ziel gesetzt</div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
