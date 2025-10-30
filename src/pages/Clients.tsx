import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Plus } from 'lucide-react';
import { ClientList } from '@/components/clients/ClientList';
import { ClientFormDialog } from '@/components/clients/ClientFormDialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { DashboardLayout } from '@/components/DashboardLayout';
import { NotificationSettingsModal } from '@/components/notifications/NotificationSettingsModal';

export type Client = {
  id: string;
  user_id: string;
  name: string;
  whatsapp: string;
  server_id: string | null;
  points: number;
  status: 'active' | 'inactive' | 'blocked';
  plan_type: 'monthly' | 'quarterly' | 'yearly' | 'custom' | null; // Corrigido de plan_id para plan_type
  plan_due_date: string | null;
  plan_value: number | null;
  app_name: string | null;
  app_mac: string | null;
  app_key: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  server?: {
    id: string;
    name: string;
    credit_value: number;
    color: string;
  };
};

const Clients = () => {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isClientFormOpen, setIsClientFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  
  // Estados para o novo modal de notificação
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [notificationClient, setNotificationClient] = useState<Client | null>(null);

  useEffect(() => {
    if (user) {
      fetchClients();
    }
  }, [user]);

  const fetchClients = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('clients')
        .select(`*, server:servers(id, name, credit_value, color)`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setClients((data || []) as Client[]);
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar clientes',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setIsClientFormOpen(true);
  };

  const handleDelete = async (clientId: string) => {
    try {
      const { error } = await supabase.from('clients').delete().eq('id', clientId);
      if (error) throw error;
      toast({ title: 'Cliente excluído', description: 'Cliente excluído com sucesso' });
      fetchClients();
    } catch (error: any) {
      toast({ title: 'Erro ao excluir cliente', description: error.message, variant: 'destructive' });
    }
  };

  // Função para abrir o modal de notificação
  const handleOpenNotificationSettings = (client: Client) => {
    setNotificationClient(client);
    setIsNotificationModalOpen(true);
  };

  const handleClientFormClose = () => {
    setIsClientFormOpen(false);
    setEditingClient(null);
  };

  const handleSuccess = () => {
    fetchClients();
    handleClientFormClose();
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">Gestão de Clientes</h1>
              <p className="text-muted-foreground">Gerencie todos os seus clientes em um só lugar</p>
            </div>
            <Button onClick={() => setIsClientFormOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Cliente
            </Button>
          </div>

          <ClientList
            clients={clients}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onNotificationSettings={handleOpenNotificationSettings}
          />
        </Card>

        <ClientFormDialog
          open={isClientFormOpen}
          onOpenChange={setIsClientFormOpen}
          client={editingClient}
          onSuccess={handleSuccess}
        />
        
        <NotificationSettingsModal
          client={notificationClient}
          open={isNotificationModalOpen}
          onOpenChange={setIsNotificationModalOpen}
        />
      </div>
    </DashboardLayout>
  );
};

export default Clients;