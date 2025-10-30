import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, X } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Button } from '../ui/button';
import { toast } from '@/hooks/use-toast';
import { useNotificationsQuery } from '@/hooks/useNotifications'; // Importa o hook centralizado

export const NotificationPanel = () => {
  const queryClient = useQueryClient();
  const { data: notifications } = useNotificationsQuery(); // Usa o hook

  const dismissMutation = useMutation({
    mutationFn: async (notification: any) => {
      const updateData: { [key: string]: boolean } = {};
      if (notification.type === '3-days') updateData.notify_3_days_before = false;
      if (notification.type === '1-day') updateData.notify_1_day_before = false;
      if (notification.type === 'due' || notification.type === 'overdue') {
        updateData.notify_on_due_date = false;
        updateData.notify_1_day_before = false;
        updateData.notify_3_days_before = false;
      }
      const { error } = await supabase.from('notification_settings').update(updateData).eq('id', notification.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Notificação descartada' });
      queryClient.invalidateQueries({ queryKey: ['active-notifications'] });
    },
    onError: (error: any) => {
      toast({ title: 'Erro ao descartar', description: error.message, variant: 'destructive' });
    }
  });

  const getBadgeVariant = (type: string) => {
    if (type === 'overdue' || type === 'due') return 'destructive';
    if (type === '1-day') return 'default';
    return 'secondary';
  };

  if (!notifications || notifications.length === 0) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-primary" />
                    Notificações de Vencimento
                </CardTitle>
                <CardDescription>
                    Você não tem nenhuma notificação ativa no momento.
                </CardDescription>
            </CardHeader>
        </Card>
    );
  }

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-primary" />
          Notificações de Vencimento
        </CardTitle>
        <CardDescription>
          Você tem {notifications.length} notificação(ões) ativa(s).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id + notification.type}
              className="group flex items-center justify-between p-3 rounded-lg border bg-card"
            >
              <div className="flex items-center gap-3">
                <div>
                  <p className="font-medium">{notification.client.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Vencimento: {format(new Date(notification.client.plan_due_date + 'T00:00:00'), "dd 'de' MMMM", { locale: ptBR })}
                  </p>
                </div>
              </div>
              <div className='flex items-center gap-2'>
                <Badge variant={getBadgeVariant(notification.type)}>
                  {notification.message}
                </Badge>
                <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => dismissMutation.mutate(notification)}>
                    <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};