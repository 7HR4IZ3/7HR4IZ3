import { integrations } from "../../../services";

export type BaseIntegrationField = {
	label: string;
	required?: boolean;
	default?: string | string[];
};

export type TextIntegrationField = BaseIntegrationField & {
	type: 'text' | 'password' | 'checkbox';
};

export type OptionsIntegrationField = BaseIntegrationField & {
	type: 'select' | 'multiselect' | 'multiinput';
	options: { id: string; label: string; selected: boolean }[];
};

export type IntegrationField = TextIntegrationField | OptionsIntegrationField;

export type IntegrationFields = {
	[key: string]: IntegrationField;
};

export type Integration = {
	id: string;
	name: string;
	icon: string;
	fields: IntegrationFields;
};

// The app lists its thirty-one services here. This demo has six made-up ones, in ../../../services.ts.

export function getAllIntegrations(): Integration[] {
  return integrations;
}

export function getIntegrationById(id: string): Integration | undefined {
	return integrations.find((integration) => integration.id === id);
}
