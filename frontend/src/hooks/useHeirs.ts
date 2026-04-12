import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useCaseHeirs(caseId: string | undefined) {
  return useQuery({
    queryKey: ['case-heirs', caseId],
    queryFn: async () => {
      if (!caseId) return [];
      const { data, error } = await supabase
        .from('heirs')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });
}

export function useAddHeir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (heir: {
      case_id: string;
      full_name: string;
      gender: string;
      relationship_type: string;
      relationship_detail?: string;
      phone_number?: string;
      email?: string;
      national_id?: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('heirs')
        .insert(heir)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['case-heirs', vars.case_id] });
    },
  });
}

export function useUpdateHeir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, caseId, updates }: { 
      id: string; 
      caseId: string; 
      updates: {
        full_name?: string;
        gender?: string;
        relationship_type?: string;
        phone_number?: string;
        email?: string;
        national_id?: string;
        notes?: string;
        is_alive?: boolean;
      };
    }) => {
      const { error } = await supabase.from('heirs').update(updates).eq('id', id);
      if (error) throw error;
      return caseId;
    },
    onSuccess: (caseId) => {
      qc.invalidateQueries({ queryKey: ['case-heirs', caseId as string] });
    },
  });
}

export function useDeleteHeir() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, caseId }: { id: string; caseId: string }) => {
      const { error } = await supabase.from('heirs').delete().eq('id', id);
      if (error) throw error;
      return caseId;
    },
    onSuccess: (caseId) => {
      qc.invalidateQueries({ queryKey: ['case-heirs', caseId] });
    },
  });
}
