import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PlanFormDialog } from './PlanFormDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type Plan = {
  id: string;
  name: string;
  value: number;
};

type PlanSelectProps = {
  value: string | null;
  onValueChange: (value: string | null) => void;
  onPlanValueChange: (value: number | null) => void;
};

export const PlanSelect = ({ value, onValueChange, onPlanValueChange }: PlanSelectProps) => {
  const [plans, setPlans] = useState<Plan[]>([
    { id: 'monthly', name: 'Mensal', value: 0 },
    { id: 'quarterly', name: 'Trimestral', value: 0 },
    { id: 'yearly', name: 'Anual', value: 0 },
  ]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleSuccess = (planId: string, planValue: number) => {
    const updatedPlans = plans.map(p => 
      p.id === planId ? { ...p, value: planValue } : p
    );
    setPlans(updatedPlans);
    setDialogOpen(false);
    onValueChange(planId);
    onPlanValueChange(planValue);
  };

  const handleSelectChange = (selectedValue: string) => {
    if (selectedValue === 'none') {
      onValueChange(null);
      onPlanValueChange(null);
    } else {
      onValueChange(selectedValue);
      const selectedPlan = plans.find(p => p.id === selectedValue);
      if (selectedPlan && selectedPlan.value > 0) {
        onPlanValueChange(selectedPlan.value);
      } else {
        setDialogOpen(true);
      }
    }
  };

  return (
    <div className="space-y-2">
      <Select value={value || 'none'} onValueChange={handleSelectChange}>
        <SelectTrigger>
          <SelectValue placeholder="Selecione um plano" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Nenhum plano</SelectItem>
          {plans.map((plan) => (
            <SelectItem key={plan.id} value={plan.id}>
              {plan.name}
              {plan.value > 0 && ` - ${new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(plan.value)}`}
            </SelectItem>
          ))}
          <SelectItem value="custom">Personalizado</SelectItem>
        </SelectContent>
      </Select>

      <PlanFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        selectedPlanId={value}
        onSuccess={handleSuccess}
      />
    </div>
  );
};
