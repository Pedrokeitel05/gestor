import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Calendar } from 'lucide-react';
import { differenceInDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const NotificationPanel = () => {
  const { user } = useAuth();

  const { data: notifications } = useQuery({
    queryKey: ['active-notifications', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Buscar configurações ativas
      const { data: settings, error: settingsError } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (settingsError) throw settingsError;
      if (!settings || settings.length === 0) return [];

      // Buscar clientes com vencimentos
      const clientIds = settings.map((s) => s.client_id);
      const { data: clients, error: clientsError } = await supabase
        .from('clients')
        .select('*')
        .in('id', clientIds)
        .not('plan_due_date', 'is', null);

      if (clientsError) throw clientsError;

      const today = new Date();
      const alerts: Array<{
        client: any;
        type: string;
        daysUntilDue: number;
        message: string;
      }> = [];

      clients?.forEach((client) => {
        const setting = settings.find((s) => s.client_id === client.id);
        if (!setting || !client.plan_due_date) return;

        const dueDate = new Date(client.plan_due_date);
        const daysUntil = differenceInDays(dueDate, today);

        if (daysUntil === 3 && setting.notify_3_days_before) {
          alerts.push({
            client,
            type: '3-days',
            daysUntilDue: daysUntil,
            message: 'Vence em 3 dias',
          });
        }

        if (daysUntil === 1 && setting.notify_1_day_before) {
          alerts.push({
            client,
            type: '1-day',
            daysUntilDue: daysUntil,
            message: 'Vence amanhã',
          });
        }

        if (daysUntil === 0 && setting.notify_on_due_date) {
          alerts.push({
            client,
            type: 'due',
            daysUntilDue: daysUntil,
            message: 'Vence hoje',
          });
        }

        if (daysUntil < 0) {
          alerts.push({
            client,
            type: 'overdue',
            daysUntilDue: daysUntil,
            message: `Vencido há ${Math.abs(daysUntil)} dia(s)`,
          });
        }
      });

      return alerts;
    },
    enabled: !!user,
    refetchInterval: 60000, // Atualiza a cada minuto
  });

  if (!notifications || notifications.length === 0) {
    return null;
  }

  const getBadgeVariant = (type: string) => {
    switch (type) {
      case 'overdue':
        return 'destructive';
      case 'due':
        return 'destructive';
      case '1-day':
        return 'default';
      default:
        return 'secondary';
    }
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-primary" />
          Notificações de Vencimento
        </CardTitle>
        <CardDescription>
          Você tem {notifications.length} notificação(ões) ativa(s)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {notifications.map((notification, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 rounded-lg border bg-card"
            >
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{notification.client.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(notification.client.plan_due_date), "dd 'de' MMMM", {
                      locale: ptBR,
                    })}
                  </p>
                </div>
              </div>
              <Badge variant={getBadgeVariant(notification.type)}>
                {notification.message}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
