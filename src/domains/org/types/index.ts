import type { DemoDatabase, EmploymentStatus } from "@/demo/schema";

/** Tabelas que o domínio org lê e escreve (nomes do dicionário da Fundação). */
export type OrgTables = Pick<
  DemoDatabase,
  | "organizations"
  | "profiles"
  | "organization_members"
  | "departments"
  | "teams"
  | "job_positions"
  | "org_people"
  | "team_memberships"
  | "roles"
  | "role_permissions"
  | "member_roles"
  | "audit_log"
  | "outbox_events"
>;

export const EMPLOYMENT_STATUS_LABEL: Record<EmploymentStatus, string> = {
  active: "Ativa",
  on_leave: "Afastada",
  terminated: "Desligada",
};

/** Linha do diretório: o que todo membro ativo vê (view org_people_directory). */
export type DirectoryEntry = {
  id: string;
  fullName: string;
  jobTitle: string | null;
  departmentId: string | null;
  departmentName: string | null;
  managerId: string | null;
  managerName: string | null;
  employmentStatus: EmploymentStatus;
  teams: { id: string; name: string; lead: boolean }[];
  hasUser: boolean;
  isMe: boolean;
};

/** Dados completos, só com people.person.read no escopo. */
export type PersonDetails = DirectoryEntry & {
  workEmail: string | null;
  startedOn: string | null;
  endedOn: string | null;
  jobPositionId: string | null;
};

export type TeamView = {
  id: string;
  name: string;
  leadName: string | null;
  members: { membershipId: string; personId: string; fullName: string; lead: boolean }[];
};

export type DepartmentView = {
  id: string;
  name: string;
  parentId: string | null;
  depth: number;
  headName: string | null;
  peopleCount: number;
  teams: TeamView[];
};

export type RoleView = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: Record<string, string>;
};

export type MemberView = {
  userId: string;
  fullName: string;
  email: string;
  memberType: "internal" | "external_consultant";
  status: string;
  expiresAt: string | null;
  roleIds: string[];
  isMe: boolean;
};

export type { CommandResult } from "@/core/commands";
