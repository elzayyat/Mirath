import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileDown, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { CalculationResult, DeceasedInfo, Heir, Madhab } from '@/lib/inheritance';
import { getHeirLabel, getHeirLabelAr } from '@/lib/inheritance';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  result: CalculationResult;
  deceased: DeceasedInfo;
  heirs: Heir[];
  madhab: Madhab;
}

const PDFDownloadButton = ({ result, deceased, heirs, madhab }: Props) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-pdf', {
        body: {
          result,
          deceased,
          heirs: heirs.map(h => ({
            ...h,
            label: getHeirLabel(h.type),
            labelAr: getHeirLabelAr(h.type),
          })),
          madhab,
        },
      });

      if (error) throw error;

      if (data?.html) {
        // Open HTML in new window for printing as PDF
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(data.html);
          printWindow.document.close();
          setTimeout(() => {
            printWindow.print();
          }, 500);
          toast({ title: 'Report opened — use Print > Save as PDF' });
        }
      }
    } catch (err) {
      console.error('PDF generation error:', err);
      toast({ title: 'Failed to generate report', description: 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" onClick={handleDownload} disabled={loading}>
      {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileDown className="w-4 h-4 mr-2" />}
      Download PDF
    </Button>
  );
};

export default PDFDownloadButton;
