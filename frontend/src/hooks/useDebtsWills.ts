import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// ============ DEBTS ============
export function useCaseDebts(caseId: string | undefined) {
  return useQuery({
    queryKey: ['case-debts', caseId],
    queryFn: async () => {
      if (!caseId) return [];
      const { data, error } = await supabase
        .from('debts')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });
}

export function useAddDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (debt: {
      case_id: string;
      creditor_name: string;
      debt_type?: string;
      amount: number;
      description?: string;
    }) => {
      const { data, error } = await supabase.from('debts').insert(debt).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, v) => qc.invalidateQueries({ queryKey: ['case-debts', v.case_id] }),
  });
}

export function useDeleteDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, caseId }: { id: string; caseId: string }) => {
      const { error } = await supabase.from('debts').delete().eq('id', id);
      if (error) throw error;
      return caseId;
    },
    onSuccess: (caseId) => qc.invalidateQueries({ queryKey: ['case-debts', caseId] }),
  });
}

// ============ FUNERAL EXPENSES ============
export function useFuneralExpenses(caseId: string | undefined) {
  return useQuery({
    queryKey: ['funeral-expenses', caseId],
    queryFn: async () => {
      if (!caseId) return [];
      const { data, error } = await supabase
        .from('funeral_expenses')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });
}

export function useAddFuneralExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (expense: {
      case_id: string;
      expense_type?: string;
      description?: string;
      amount: number;
      paid_by?: string;
    }) => {
      const { data, error } = await supabase.from('funeral_expenses').insert(expense).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, v) => qc.invalidateQueries({ queryKey: ['funeral-expenses', v.case_id] }),
  });
}

export function useDeleteFuneralExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, caseId }: { id: string; caseId: string }) => {
      const { error } = await supabase.from('funeral_expenses').delete().eq('id', id);
      if (error) throw error;
      return caseId;
    },
    onSuccess: (caseId) => qc.invalidateQueries({ queryKey: ['funeral-expenses', caseId] }),
  });
}

// ============ WILLS / BEQUESTS ============
export function useCaseWills(caseId: string | undefined) {
  return useQuery({
    queryKey: ['case-wills', caseId],
    queryFn: async () => {
      if (!caseId) return [];
      const { data, error } = await supabase
        .from('wills')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });
}

export function useAddWill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (will: {
      case_id: string;
      beneficiary_name?: string;
      beneficiary_type?: string;
      amount?: number;
      percentage_of_estate?: number;
      description?: string;
    }) => {
      const { data, error } = await supabase.from('wills').insert(will).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, v) => qc.invalidateQueries({ queryKey: ['case-wills', v.case_id] }),
  });
}

export function useDeleteWill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, caseId }: { id: string; caseId: string }) => {
      const { error } = await supabase.from('wills').delete().eq('id', id);
      if (error) throw error;
      return caseId;
    },
    onSuccess: (caseId) => qc.invalidateQueries({ queryKey: ['case-wills', caseId] }),
  });
}
