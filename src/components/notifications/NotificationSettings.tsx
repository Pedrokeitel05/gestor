import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Bell } from 'lucide-react';

export const NotificationSettings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [notify3Days, setNotify3Days] = useState(false);
  const [notify1Day, setNotify1Day] = useState(false);
  const [notifyOnDue, setNotifyOnDue] = useState(false);

  const { data: clients } = useQuery({
    queryKey: ['clients', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('user_id', user?.id)
        .order('name');
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: existingSettings } = useQuery({
    queryKey: ['notification-settings', selectedClientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('client_id', selectedClientId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!selectedClientId,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedClientId || !user) return;

      const settings = {
        user_id: user.id,
        client_id: selectedClientId,
        notify_3_days_before: notify3Days,
        notify_1_day_before: notify1Day,
        notify_on_due_date: notifyOnDue,
        is_active: true,
      };

      if (existingSettings) {
        const { error } = await supabase
          .from('notification_settings')
          .update(settings)
          .eq('id', existingSettings.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('notification_settings')
          .insert(settings);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notification-settings'] });
      toast({
        title: 'Configuração salva',
        description: 'As notificações foram configuradas com sucesso.',
      });
    },
    onError: () => {
      toast({
        title: 'Erro',
        description: 'Não foi possível salvar as configurações.',
        variant: 'destructive',
      });
    },
  });

  const handleClientChange = (clientId: string) => {
    setSelectedClientId(clientId);
    setNotify3Days(false);
    setNotify1Day(false);
    setNotifyOnDue(false);
  };

  // Atualizar checkboxes quando carrega configurações existentes
  useState(() => {
    if (existingSettings) {
      setNotify3Days(existingSettings.notify_3_days_before);
      setNotify1Day(existingSettings.notify_1_day_before);
      setNotifyOnDue(existingSettings.notify_on_due_date);
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Configurar Notificações
        </CardTitle>
        <CardDescription>
          Escolha quando deseja ser notificado sobre vencimentos
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Cliente</Label>
          <Select value={selectedClientId} onValueChange={handleClientChange}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione um cliente" />
            </SelectTrigger>
            <SelectContent>
              {clients?.map((client) => (
                <SelectItem key={client.id} value={client.id}>
                  {client.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedClientId && (
          <>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="notify-3-days"
                  checked={notify3Days}
                  onCheckedChange={(checked) => setNotify3Days(checked as boolean)}
                />
                <Label htmlFor="notify-3-days" className="cursor-pointer">
                  3 dias antes do vencimento
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="notify-1-day"
                  checked={notify1Day}
                  onCheckedChange={(checked) => setNotify1Day(checked as boolean)}
                />
                <Label htmlFor="notify-1-day" className="cursor-pointer">
                  1 dia antes do vencimento
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="notify-due"
                  checked={notifyOnDue}
                  onCheckedChange={(checked) => setNotifyOnDue(checked as boolean)}
                />
                <Label htmlFor="notify-due" className="cursor-pointer">
                  No dia do vencimento
                </Label>
              </div>
            </div>

            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="w-full"
            >
              Salvar Configuração
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};
