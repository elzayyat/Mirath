import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useAssetTypes() {
  return useQuery({
    queryKey: ['asset-types'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('asset_types')
        .select('*')
        .order('category', { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useCaseAssets(caseId: string | undefined) {
  return useQuery({
    queryKey: ['case-assets', caseId],
    queryFn: async () => {
      if (!caseId) return [];
      const { data, error } = await supabase
        .from('case_assets')
        .select('*, asset_types(*)')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });
}

export function useAddCaseAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (asset: {
      case_id: string;
      asset_type_id: string;
      name_en?: string;
      name_ar?: string;
      quantity?: number;
      unit?: string;
      currency_code?: string;
      value_per_unit?: number;
      asset_details?: Record<string, unknown>;
      physical_location?: string;
      notes?: string;
    }) => {
      const row = {
        case_id: asset.case_id,
        asset_type_id: asset.asset_type_id,
        name_en: asset.name_en,
        name_ar: asset.name_ar,
        quantity: asset.quantity,
        unit: asset.unit,
        currency_code: asset.currency_code,
        value_per_unit: asset.value_per_unit,
        asset_details: asset.asset_details as any,
        physical_location: asset.physical_location,
        notes: asset.notes,
      };
      const { data, error } = await supabase
        .from('case_assets')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['case-assets', vars.case_id] });
    },
  });
}

export function useDeleteCaseAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, caseId }: { id: string; caseId: string }) => {
      const { error } = await supabase.from('case_assets').delete().eq('id', id);
      if (error) throw error;
      return caseId;
    },
    onSuccess: (caseId) => {
      qc.invalidateQueries({ queryKey: ['case-assets', caseId] });
    },
  });
}

export interface AssetType {
  id: string;
  name: string;
  category: string;
}

export interface Asset {
  id: string;
  name: string;
  total_value: number;
  asset_type_id: string;
  [key: string]: any; // For additional dynamic fields
}

export interface Debt {
  id: string;
  creditor_name: string;
  debt_type: string;
  amount: number;
}

export interface FuneralExpense {
  id: string;
  expense_type: string;
  paid_by?: string;
  amount: number;
}

export interface Will {
  id: string;
  beneficiary_name: string;
  description?: string;
  amount: number;
}
