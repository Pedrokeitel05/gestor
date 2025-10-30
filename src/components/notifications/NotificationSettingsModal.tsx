import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Client } from '@/pages/Clients';

type NotificationSettingsModalProps = {
  client: Client | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// CORREÇÃO: Tipo completo com todas as propriedades retornadas pelo Supabase
type NotificationSetting = {
  id: string;
  client_id: string;
  created_at: string;
  is_active: boolean;
  notify_1_day_before: boolean;
  notify_3_days_before: boolean;
  notify_on_due_date: boolean;
  updated_at: string;
  user_id: string;
  notify_custom_days_before: number | null;
};

export const NotificationSettingsModal = ({ client, open, onOpenChange }: NotificationSettingsModalProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [notify3Days, setNotify3Days] = useState(false);
  const [notify1Day, setNotify1Day] = useState(false);
  const [notifyOnDue, setNotifyOnDue] = useState(false);
  const [isCustom, setIsCustom] = useState(false);
  const [customDays, setCustomDays] = useState<number | ''>('');

  const { data: existingSettings, isLoading: isLoadingSettings } = useQuery<NotificationSetting | null>({
    queryKey: ['notification-settings', client?.id],
    queryFn: async () => {
      if (!client) return null;
      const { data, error } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('client_id', client.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!client && open,
  });

  useEffect(() => {
    if (existingSettings) {
      setNotify3Days(existingSettings.notify_3_days_before ?? false);
      setNotify1Day(existingSettings.notify_1_day_before ?? false);
      setNotifyOnDue(existingSettings.notify_on_due_date ?? false);
      
      const customValue = existingSettings.notify_custom_days_before;
      if (customValue !== null && customValue > 0) {
        setIsCustom(true);
        setCustomDays(customValue);
      } else {
        setIsCustom(false);
        setCustomDays('');
      }
    } else {
      setNotify3Days(false);
      setNotify1Day(false);
      setNotifyOnDue(false);
      setIsCustom(false);
      setCustomDays('');
    }
  }, [existingSettings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!client || !user) return;
      
      const settings = {
        user_id: user.id,
        client_id: client.id,
        notify_3_days_before: notify3Days,
        notify_1_day_before: notify1Day,
        notify_on_due_date: notifyOnDue,
        notify_custom_days_before: isCustom && Number(customDays) > 0 ? Number(customDays) : null,
        is_active: true,
      };

      if (existingSettings) {
        const { error } = await supabase.from('notification_settings').update(settings).eq('id', existingSettings.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('notification_settings').insert(settings);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notification-settings', client?.id] });
      toast({ title: 'Configuração salva!' });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  if (!client) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Notificações para {client.name}</DialogTitle>
          <DialogDescription>
            Escolha quando deseja ser notificado sobre o vencimento deste cliente.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {isLoadingSettings ? <p>Carregando...</p> : (
            <>
              <div className="flex items-center space-x-2">
                <Checkbox id="notify-3-days" checked={notify3Days} onCheckedChange={(c) => setNotify3Days(!!c)} />
                <Label htmlFor="notify-3-days">3 dias antes do vencimento</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="notify-1-day" checked={notify1Day} onCheckedChange={(c) => setNotify1Day(!!c)} />
                <Label htmlFor="notify-1-day">1 dia antes do vencimento</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox id="notify-due" checked={notifyOnDue} onCheckedChange={(c) => setNotifyOnDue(!!c)} />
                <Label htmlFor="notify-due">No dia do vencimento</Label>
              </div>
              <div className="flex items-center space-x-2 mt-4 pt-4 border-t">
                 <Checkbox id="notify-custom" checked={isCustom} onCheckedChange={(c) => setIsCustom(!!c)} />
                <Label htmlFor="notify-custom">Personalizado</Label>
              </div>
              {isCustom && (
                <div className="pl-6 space-y-2">
                  <Label htmlFor="custom-days">Dias antes do vencimento</Label>
                  <Input 
                    id="custom-days" 
                    type="number" 
                    placeholder="Ex: 15" 
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                  />
                </div>
              )}
            </>
          )}
        </div>
        <div className="flex justify-end">
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};