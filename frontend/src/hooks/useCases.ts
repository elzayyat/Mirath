import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { DeceasedInfo, Heir, Madhab, CalculationResult } from '@/lib/inheritance';

export interface CaseRecord {
  id: string;
  title: string;
  deceased_name: string;
  deceased_gender: string;
  total_estate: number;
  debts: number;
  funeral_expenses: number;
  bequests: number;
  madhab: string;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaseHeirRecord {
  id: string;
  case_id: string;
  heir_type: string;
  heir_count: number;
}

export function useCases() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['cases', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cases')
        .select('*')
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data as CaseRecord[];
    },
    enabled: !!user,
  });
}

export function useCase(caseId: string | undefined) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['case', caseId],
    queryFn: async () => {
      if (!caseId) throw new Error('No case ID');
      const [caseRes, heirsRes] = await Promise.all([
        supabase.from('cases').select('*').eq('id', caseId).single(),
        supabase.from('case_heirs').select('*').eq('case_id', caseId),
      ]);
      if (caseRes.error) throw caseRes.error;
      if (heirsRes.error) throw heirsRes.error;
      return {
        case: caseRes.data as CaseRecord,
        heirs: heirsRes.data as CaseHeirRecord[],
      };
    },
    enabled: !!user && !!caseId,
  });
}

export function useSaveCase() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      deceased,
      heirs,
      madhab,
      title,
      result,
      existingCaseId,
    }: {
      deceased: DeceasedInfo;
      heirs: Heir[];
      madhab: Madhab;
      title: string;
      result?: CalculationResult;
      existingCaseId?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const caseData = {
        user_id: user.id,
        title,
        deceased_name: deceased.name,
        deceased_gender: deceased.gender,
        total_estate: deceased.totalEstate,
        debts: deceased.debts,
        funeral_expenses: deceased.funeralExpenses,
        bequests: deceased.bequests,
        madhab,
        status: result ? 'calculated' : 'draft',
      };

      let caseId: string;

      if (existingCaseId) {
        const { error } = await supabase
          .from('cases')
          .update(caseData)
          .eq('id', existingCaseId);
        if (error) throw error;
        caseId = existingCaseId;

        // Delete old heirs and re-insert
        await supabase.from('case_heirs').delete().eq('case_id', caseId);
      } else {
        const { data, error } = await supabase
          .from('cases')
          .insert(caseData)
          .select('id')
          .single();
        if (error) throw error;
        caseId = data.id;
      }

      // Insert heirs
      if (heirs.length > 0) {
        const heirRows = heirs.map(h => ({
          case_id: caseId,
          heir_type: h.type,
          heir_count: h.count,
        }));
        const { error } = await supabase.from('case_heirs').insert(heirRows);
        if (error) throw error;
      }

      // Save calculation if available
      if (result) {
        // Get current version count
        const { count } = await supabase
          .from('calculations')
          .select('*', { count: 'exact', head: true })
          .eq('case_id', caseId);

        const { error } = await supabase.from('calculations').insert({
          case_id: caseId,
          version: (count || 0) + 1,
          distributable_estate: result.distributableEstate,
          total_allocated: result.totalAllocated,
          awl_applied: result.awlApplied,
          radd_applied: result.raddApplied,
          shares: JSON.parse(JSON.stringify(result.shares)),
          notes: JSON.parse(JSON.stringify(result.notes)),
        });
        if (error) throw error;
      }

      // Audit log
      await supabase.from('audit_log').insert({
        user_id: user.id,
        action: existingCaseId ? 'update' : 'create',
        entity_type: 'case',
        entity_id: caseId,
        details: { title },
      });

      return caseId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });
}

export function useDeleteCase() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (caseId: string) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase.from('cases').delete().eq('id', caseId);
      if (error) throw error;

      await supabase.from('audit_log').insert({
        user_id: user.id,
        action: 'delete',
        entity_type: 'case',
        entity_id: caseId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });
}
