"use client";

import { useState, useMemo } from "react";
import { LegalDocument } from "@/types/legal";
import {
  extractClientTemplateVariables, renderLegalTemplate, legalTemplatesCollection,
} from "@/lib/legal-templates-data";
import type { LegalTemplateGeneratorModalProps } from "./shared";

export function useLegalTemplateGeneratorModalModel({
  isOpen,
  onClose,
  template,
  clients,
  matters,
  preSelectedClientId,
  onSaveDocument,
}: LegalTemplateGeneratorModalProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(template?.id || legalTemplatesCollection[0].id);
  const [selectedClientId, setSelectedClientId] = useState<string>(preSelectedClientId || clients[0]?.id || "");
  const [selectedMatterId, setSelectedMatterId] = useState<string>("");
  const [variableOverrides, setVariableOverrides] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"preview" | "fields">("preview");
  const [isManualEditing, setIsManualEditing] = useState(false);
  const [editedBody, setEditedBody] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const currentTemplate = useMemo(() => {
    return legalTemplatesCollection.find((t) => t.id === selectedTemplateId) || template || legalTemplatesCollection[0];
  }, [selectedTemplateId, template]);

  const selectedClient = useMemo(() => {
    return clients.find((c) => c.id === selectedClientId) || clients[0] || null;
  }, [clients, selectedClientId]);

  const clientMatters = useMemo(() => {
    if (!selectedClient) return [];
    return matters.filter(
      (m) => m.clientId === selectedClient.id || m.clientName === selectedClient.name
    );
  }, [matters, selectedClient]);

  const selectedMatter = useMemo(() => {
    return clientMatters.find((m) => m.id === selectedMatterId) || undefined;
  }, [clientMatters, selectedMatterId]);

  // Declarative computation of variables: combines client/matter auto-fill with defaults and user overrides
  const variables = useMemo(() => {
    if (!currentTemplate || !selectedClient) return {};

    const base = extractClientTemplateVariables(selectedClient, selectedMatter);

    currentTemplate.variables.forEach((v) => {
      if ((base[v.key] === undefined || base[v.key] === "") && v.defaultValue) {
        base[v.key] = v.defaultValue;
      }
    });

    return { ...base, ...variableOverrides };
  }, [currentTemplate, selectedClient, selectedMatter, variableOverrides]);

  // Render template body
  const renderedContent = useMemo(() => {
    if (!currentTemplate) return "";
    if (isManualEditing && editedBody) return editedBody;
    return renderLegalTemplate(currentTemplate.templateBody, variables);
  }, [currentTemplate, variables, isManualEditing, editedBody]);

  const handleVariableChange = (key: string, value: string) => {
    setVariableOverrides((prev) => ({ ...prev, [key]: value }));
    if (isManualEditing) {
      setIsManualEditing(false);
    }
  };

  const handleResetToAutoFill = () => {
    setVariableOverrides({});
    setIsManualEditing(false);
    setEditedBody("");
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(renderedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handlePrintDocument = () => {
    window.print();
  };

  const handleSaveToArchive = () => {
    if (!currentTemplate || !selectedClient) return;
    const newDoc: LegalDocument = {
      id: `DOC-TPL-${Date.now()}`,
      title: `${currentTemplate.title} — ${selectedClient.name}`,
      type: currentTemplate.category === "إنذارات ومحاضر" ? "إنذار رسمي" :
            currentTemplate.category === "عقود واتفاقيات" ? "عقد واتفاقية" :
            currentTemplate.category === "لوائح وصحف دعاوى" ? "صحيفة دعوى" : "مذكرة دفاع",
      caseNumber: selectedMatter?.caseNumber || "توثيق رسمي",
      clientName: selectedClient.name,
      date: new Date().toISOString().split("T")[0],
      fileSize: "1.8 MB (محرر رقمياً)",
      status: "نهائي معتمد",
    };

    if (onSaveDocument) {
      onSaveDocument(newDoc);
    }
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  if (!isOpen || !currentTemplate) return null;
  return {
    activeTab,
    clientMatters,
    clients,
    copied,
    currentTemplate,
    editedBody,
    handleCopyText,
    handlePrintDocument,
    handleResetToAutoFill,
    handleSaveToArchive,
    handleVariableChange,
    isManualEditing,
    onClose,
    renderedContent,
    savedSuccess,
    selectedClient,
    selectedClientId,
    selectedMatterId,
    selectedTemplateId,
    setActiveTab,
    setEditedBody,
    setIsManualEditing,
    setSelectedClientId,
    setSelectedMatterId,
    setSelectedTemplateId,
    variables
  };
}

export type LegalTemplateGeneratorModalModel = NonNullable<ReturnType<typeof useLegalTemplateGeneratorModalModel>>;
