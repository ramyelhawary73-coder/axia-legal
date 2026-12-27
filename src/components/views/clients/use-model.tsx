"use client";

import { useEffect, useState } from "react";
import { Client, Matter } from "@/types/legal";
import { createPersistentClient, loadPersistentClients } from "@/lib/clients-client";
import { loadMattersWorkspace } from "@/lib/matters-client";
import { useActionContextMenu } from "@/components/action-context-menu";
import type { ClientsViewProps } from "./shared";

export function useClientsViewModel({
  selectedClientId,
  onCloseClientDashboard,
  onWorkspaceChanged,
}: ClientsViewProps = {}) {
  const [clients, setClients] = useState<Client[]>([]);
  const [matters, setMatters] = useState<Matter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSavingClient, setIsSavingClient] = useState(false);
  const [localSelectedClientId, setLocalSelectedClientId] = useState<string | null>(null);
  const effectiveClientId = selectedClientId ?? localSelectedClientId;
  const selectedClient = effectiveClientId ? clients.find((c) => c.id === effectiveClientId) || null : null;
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [isNewClientOpen, setIsNewClientOpen] = useState(false);
  const clientActionMenu = useActionContextMenu();

  // New Client Form
  const [name, setName] = useState("");
  const [type, setType] = useState<Client["type"]>("شركة / مؤسسة");
  const [nationalIdOrCr, setNationalIdOrCr] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    let cancelled = false;

    void Promise.all([loadPersistentClients(), loadMattersWorkspace()])
      .then(([loadedClients, workspace]) => {
        if (cancelled) return;
        setClients(loadedClients);
        setMatters(workspace.matters);
        setSyncError(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setSyncError(
          error instanceof Error ? error.message : "تعذر تحميل بيانات الموكلين.",
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isSavingClient) return;

    setIsSavingClient(true);
    setSyncError(null);

    try {
      const newClient = await createPersistentClient({
        name: name.trim(),
        type,
        nationalIdOrCr: nationalIdOrCr.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
      });

      setClients((current) => [newClient, ...current]);
      await onWorkspaceChanged?.();
      setIsNewClientOpen(false);
      setName("");
      setPhone("");
      setNationalIdOrCr("");
      setEmail("");
      setAddress("");
    } catch (error) {
      setSyncError(
        error instanceof Error ? error.message : "تعذر حفظ بيانات الموكل.",
      );
    } finally {
      setIsSavingClient(false);
    }
  };

  const getClientActions = (client: Client) => [
    {
      id: "open",
      label: "فتح لوحة الموكل",
      onSelect: () => setLocalSelectedClientId(client.id),
    },
    {
      id: "copy-phone",
      label: "نسخ رقم الهاتف",
      disabled: !client.phone || client.phone === "غير مسجل",
      onSelect: async () => {
        await navigator.clipboard.writeText(client.phone);
      },
    },
    {
      id: "copy-email",
      label: "نسخ البريد الإلكتروني",
      disabled: !client.email || client.email === "غير مسجل",
      onSelect: async () => {
        await navigator.clipboard.writeText(client.email);
      },
    },
  ];

  const filteredClients = clients.filter((client) => {
    const matchesSearch =
      client.name.includes(search) ||
      client.phone.includes(search) ||
      client.nationalIdOrCr.includes(search);
    const matchesType = filterType === "all" || client.type === filterType;
    return matchesSearch && matchesType;
  });

  // If a client is selected, render the Client Detail Dashboard
  return {
    address,
    clientActionMenu,
    clients,
    email,
    filterType,
    filteredClients,
    getClientActions,
    handleCreateClient,
    isLoading,
    isNewClientOpen,
    isSavingClient,
    matters,
    name,
    nationalIdOrCr,
    onCloseClientDashboard,
    onWorkspaceChanged,
    phone,
    search,
    selectedClient,
    setAddress,
    setEmail,
    setFilterType,
    setIsNewClientOpen,
    setLocalSelectedClientId,
    setMatters,
    setName,
    setNationalIdOrCr,
    setPhone,
    setSearch,
    setType,
    syncError,
    type
  };
}

export type ClientsViewModel = ReturnType<typeof useClientsViewModel>;
