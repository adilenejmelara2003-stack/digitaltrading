import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export const useExchangeName = () => {
  const [exchangeName, setExchangeName] = useState<string>("Crypto Exchange");

  useEffect(() => {
    const fetchExchangeName = async () => {
      const { data } = await supabase
        .from('platform_settings')
        .select('value')
        .eq('key', 'exchange_name')
        .maybeSingle();

      if (!data || data.value === null || data.value === undefined) return;

      let value: any = data.value;
      if (typeof value === 'string') {
        // Try to safely JSON.parse but fall back to raw string on failure
        try {
          value = JSON.parse(value);
        } catch (e) {
          // not JSON, use raw string
          value = value;
        }
      }

  setExchangeName((value && typeof value === 'string') ? value : (value?.name || value || "Crypto Exchange"));
    };

    fetchExchangeName();

    // Subscribe to changes
    const subscription = supabase
      .channel('platform_settings_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'platform_settings',
        filter: 'key=eq.exchange_name'
      }, () => {
        fetchExchangeName();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return exchangeName;
};

