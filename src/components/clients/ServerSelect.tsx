import { useEffect, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Plus, Pencil } from 'lucide-react';
import { ServerFormDialog } from './ServerFormDialog';
import { ServerEditDialog } from './ServerEditDialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

type Server = {
  id: string;
  name: string;
  credit_value: number;
  color: string;
};

type ServerSelectProps = {
  value: string | null;
  onValueChange: (value: string | null) => void;
};

export const ServerSelect = ({ value, onValueChange }: ServerSelectProps) => {
  const [servers, setServers] = useState<Server[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServers = async () => {
    try {
      const { data, error } = await supabase
        .from('servers')
        .select('*')
        .order('name');

      if (error) throw error;
      setServers(data || []);
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar servidores',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSuccess = () => {
    fetchServers();
    setIsDialogOpen(false);
    setIsEditDialogOpen(false);
  };

  const handleEdit = (server: Server) => {
    setSelectedServer(server);
    setIsEditDialogOpen(true);
  };

  return (
    <>
      <div className="flex gap-2">
        <Select
          value={value || undefined}
          onValueChange={(val) => onValueChange(val === 'none' ? null : val)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione um servidor" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Nenhum servidor</SelectItem>
            {servers.map((server) => (
              <SelectItem key={server.id} value={server.id}>
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: server.color }}
                  />
                  <span>{server.name}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {value && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              const server = servers.find(s => s.id === value);
              if (server) handleEdit(server);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setIsDialogOpen(true)}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <ServerFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={handleSuccess}
      />

      <ServerEditDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        server={selectedServer}
        onSuccess={handleSuccess}
      />
    </>
  );
};
