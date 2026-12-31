import { useState } from "react";
import { Button, IconButton } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { Checkbox, SelectField, TextField } from "../../components/fields";
import { Icon } from "../../components/Icon";
import { ConfirmDialog } from "../../components/ReasonDialog";
import { CardLines, Table } from "../../components/Table";
import {
  Actions,
  Avatar,
  Badge,
  Load,
  Ltr,
  Toolbar,
} from "../../components/ui";
import { Page } from "../../layout/Page";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useGet, useSave } from "../../lib/data";
import { useI18n } from "../../lib/i18n";
import { PERMISSIONS, ROLES } from "../../lib/labels";
import type { Permission, Role, Staff } from "../../lib/types";

const useRoleName = () => {
  const { label } = useI18n();
  return ({ role, name }: Pick<Role, "role" | "name">) =>
    name ?? (label(ROLES[role]) || role);
};

const MemberDialog = ({
  member,
  roles,
  onClose,
}: {
  member?: Staff;
  roles: Role[];
  onClose: () => void;
}) => {
  const { t } = useI18n();
  const { staff } = useAuth();
  const roleName = useRoleName();
  const [form, setForm] = useState({
    name: member?.name ?? "",
    email: member?.email ?? "",
    role: member?.role ?? "",
  });
  const own = member?.id === staff?.id;
  const save = useSave(
    () =>
      member
        ? api.patch(`/staff/${member.id}`, {
            name: form.name,
            ...(!own && { role: form.role }),
          })
        : api.post("/staff", form),
    {
      done: member
        ? t("Saved", "تم الحفظ")
        : t("Invitation sent", "تم إرسال الدعوة"),
      onDone: onClose,
    },
  );
  return (
    <Dialog
      title={
        member
          ? t("Edit member", "تعديل العضو")
          : t("Invite member", "دعوة عضو")
      }
      subtitle={
        member
          ? undefined
          : t(
              "They get an email with a link to choose a password",
              "تصل إليه رسالة برابط لاختيار كلمة المرور",
            )
      }
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={member ? t("Save", "حفظ") : t("Send invitation", "إرسال الدعوة")}
      busy={save.isPending}
    >
      <TextField
        label={t("Name", "الاسم")}
        value={form.name}
        onChange={(name) => setForm({ ...form, name })}
        minLength={2}
        required
      />
      <TextField
        label={t("Email", "البريد الإلكتروني")}
        type="email"
        dir="ltr"
        value={form.email}
        onChange={(email) => setForm({ ...form, email })}
        error={save.error?.field("email")}
        disabled={Boolean(member)}
        required
      />
      <SelectField
        label={t("Role", "الدور")}
        value={form.role}
        onChange={(role) => setForm({ ...form, role })}
        placeholder={t("Choose role", "اختر الدور")}
        options={roles.map((role) => ({
          value: role.role,
          label: roleName(role),
        }))}
        disabled={own}
        hint={
          own
            ? t(
                "Another admin can change your role",
                "يمكن لمدير نظام آخر تغيير دورك",
              )
            : undefined
        }
        required
      />
    </Dialog>
  );
};

const RoleDialog = ({
  role,
  onClose,
}: {
  role?: Role;
  onClose: () => void;
}) => {
  const { t, label } = useI18n();
  const [name, setName] = useState(role?.name ?? "");
  const [permissions, setPermissions] = useState(role?.permissions ?? []);
  const [deleting, setDeleting] = useState(false);
  const save = useSave(
    () =>
      role
        ? api.patch(`/staff/roles/${role.role}`, { name, permissions })
        : api.post("/staff/roles", { name, permissions }),
    { done: t("Role saved", "تم حفظ الدور"), onDone: onClose },
  );
  const remove = useSave(() => api.delete(`/staff/roles/${role?.role}`), {
    done: t("Role deleted", "تم حذف الدور"),
    onDone: onClose,
  });
  if (deleting) {
    return (
      <ConfirmDialog
        title={t("Delete role", "حذف الدور")}
        text={t(
          "A role that has members can't be deleted. Give them another role first.",
          "الدور الذي له أعضاء لا يُحذف. اختر لهم دورًا آخر أولًا.",
        )}
        submit={t("Delete", "حذف")}
        busy={remove.isPending}
        onClose={() => setDeleting(false)}
        onSubmit={() => remove.mutate()}
      />
    );
  }
  return (
    <Dialog
      title={role ? t("Edit role", "تعديل الدور") : t("Add role", "إضافة دور")}
      onClose={onClose}
      onSubmit={() => save.mutate()}
      submit={t("Save role", "حفظ الدور")}
      disabled={!permissions.length}
      busy={save.isPending}
    >
      <TextField
        label={t("Role name", "اسم الدور")}
        value={name}
        onChange={setName}
        minLength={2}
        maxLength={50}
        required
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-medium">
          {t("What they can do", "ما الذي يستطيع فعله")}
        </legend>
        {(Object.keys(PERMISSIONS) as Permission[]).map((key) => (
          <Checkbox
            key={key}
            label={label(PERMISSIONS[key])}
            checked={permissions.includes(key)}
            onChange={(on) =>
              setPermissions(
                on
                  ? [...permissions, key]
                  : permissions.filter((item) => item !== key),
              )
            }
          />
        ))}
      </fieldset>
      {role && (
        <Button
          small
          variant="text"
          className="self-start text-danger"
          onClick={() => setDeleting(true)}
        >
          {t("Delete role", "حذف الدور")}
        </Button>
      )}
    </Dialog>
  );
};

const Matrix = ({
  roles,
  onEdit,
}: {
  roles: Role[];
  onEdit: (role: Role) => void;
}) => {
  const { t, label } = useI18n();
  const roleName = useRoleName();
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-title font-semibold">
        {t("Permissions by role", "صلاحيات كل دور")}
      </h2>
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[720px] text-start">
          <thead className="border-b border-line bg-subtle text-muted">
            <tr>
              <th className="px-5 py-3 text-start font-medium">
                {t("Permission", "الصلاحية")}
              </th>
              {roles.map((role) => (
                <th
                  key={role.role}
                  className="px-3 py-3 text-center font-medium"
                >
                  <span className="inline-flex items-center gap-1">
                    {roleName(role)}
                    {role.name !== null && (
                      <IconButton
                        icon="edit"
                        label={t(`Edit ${role.name}`, `تعديل ${role.name}`)}
                        className="size-7!"
                        onClick={() => onEdit(role)}
                      />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(Object.keys(PERMISSIONS) as Permission[]).map((key) => (
              <tr key={key}>
                <th className="px-5 py-3 text-start font-normal">
                  {label(PERMISSIONS[key])}
                </th>
                {roles.map((role) => (
                  <td key={role.role} className="px-3 py-3">
                    {role.permissions.includes(key) ? (
                      <span
                        className="flex justify-center"
                        role="img"
                        aria-label={t("Yes", "نعم")}
                      >
                        <Icon name="check" />
                      </span>
                    ) : (
                      <span
                        className="block text-center text-line-strong"
                        role="img"
                        aria-label={t("No", "لا")}
                      >
                        –
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

type Open =
  | { type: "invite" }
  | { type: "member" | "disable"; member: Staff }
  | { type: "role"; role?: Role };

const Members = ({ members, roles }: { members: Staff[]; roles: Role[] }) => {
  const { t, ago } = useI18n();
  const { staff } = useAuth();
  const roleName = useRoleName();
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const status = useSave(
    ({ id, status: next }: { id: string; status: string }) =>
      api.patch(`/staff/${id}`, { status: next }),
    { done: t("Saved", "تم الحفظ"), onDone: close },
  );
  const invite = useSave((id: string) => api.post(`/staff/${id}/invite`), {
    done: t("Invitation sent again", "تم إرسال الدعوة من جديد"),
  });
  const name = (member: Staff) =>
    roleName({ role: member.role, name: member.roleName });
  const seen = (member: Staff) =>
    member.lastSignInAt
      ? ago(member.lastSignInAt)
      : t("Not signed in yet", "لم يدخل بعد");
  const badge = (member: Staff) => {
    const { tone, text } = {
      active: { tone: "success", text: t("Active", "مفعّل") },
      invited: { tone: "warning", text: t("Invited", "بانتظار قبول الدعوة") },
      disabled: { tone: "neutral", text: t("Off", "موقوف") },
    }[member.status] as { tone: "success"; text: string };
    return <Badge tone={tone}>{text}</Badge>;
  };
  const actions = (member: Staff) => (
    <span className="flex items-center justify-end gap-1">
      {member.status === "invited" && (
        <Button
          small
          busy={invite.isPending}
          onClick={() => invite.mutate(member.id)}
        >
          {t("Invite again", "إعادة الدعوة")}
        </Button>
      )}
      {member.status === "active" && member.id !== staff?.id && (
        <Button small onClick={() => setOpen({ type: "disable", member })}>
          {t("Turn off", "إيقاف")}
        </Button>
      )}
      {member.status === "disabled" && (
        <Button
          small
          busy={status.isPending}
          onClick={() => status.mutate({ id: member.id, status: "active" })}
        >
          {t("Turn on", "تفعيل")}
        </Button>
      )}
      <IconButton
        icon="edit"
        label={t(`Edit ${member.name}`, `تعديل ${member.name}`)}
        onClick={() => setOpen({ type: "member", member })}
      />
    </span>
  );
  return (
    <>
      <Toolbar>
        <h2 className="text-title font-semibold">{t("Members", "الأعضاء")}</h2>
        <Actions>
          <Button icon="plus" onClick={() => setOpen({ type: "role" })}>
            {t("Add role", "إضافة دور")}
          </Button>
          <Button
            variant="primary"
            icon="user-plus"
            onClick={() => setOpen({ type: "invite" })}
          >
            {t("Invite member", "دعوة عضو")}
          </Button>
        </Actions>
      </Toolbar>
      <Table
        rows={members}
        id={(row) => row.id}
        minWidth={820}
        columns={[
          {
            title: t("Member", "العضو"),
            width: "1.6fr",
            cell: (row) => (
              <span className="flex items-center gap-3">
                <Avatar name={row.name} size={36} />
                <span className="min-w-0">
                  <span className="block font-medium">{row.name}</span>
                  <span className="block text-caption text-muted">
                    <Ltr>{row.email}</Ltr>
                  </span>
                </span>
              </span>
            ),
          },
          { title: t("Role", "الدور"), width: "1fr", cell: name },
          {
            title: t("Last sign-in", "آخر دخول"),
            width: "150px",
            cell: seen,
          },
          { title: t("Status", "الحالة"), width: "140px", cell: badge },
          { width: "170px", cell: actions },
        ]}
        card={(row) => (
          <CardLines
            title={row.name}
            badge={badge(row)}
            line={<Ltr>{row.email}</Ltr>}
            start={`${name(row)} · ${seen(row)}`}
            end={actions(row)}
          />
        )}
        empty={null}
      />
      <Matrix
        roles={roles}
        onEdit={(role) => setOpen({ type: "role", role })}
      />
      {open?.type === "invite" && (
        <MemberDialog roles={roles} onClose={close} />
      )}
      {open?.type === "member" && (
        <MemberDialog member={open.member} roles={roles} onClose={close} />
      )}
      {open?.type === "role" && <RoleDialog role={open.role} onClose={close} />}
      {open?.type === "disable" && (
        <ConfirmDialog
          title={t("Turn off this account?", "تأكيد إيقاف الحساب")}
          text={t(
            `${open.member.name} is signed out right away and can't open the dashboard until you turn the account on again.`,
            `سيُسجَّل خروج ${open.member.name} فورًا، ولن يُفتح له الداشبورد حتى تفعّل الحساب من جديد.`,
          )}
          submit={t("Turn off", "إيقاف")}
          busy={status.isPending}
          onClose={close}
          onSubmit={() =>
            status.mutate({ id: open.member.id, status: "disabled" })
          }
        />
      )}
    </>
  );
};

const Team = () => {
  const { t, count } = useI18n();
  const members = useGet<Staff[]>("/staff");
  const roles = useGet<Role[]>("/staff/roles");
  return (
    <Page
      title={t("Team and permissions", "الفريق والصلاحيات")}
      subtitle={
        members.data
          ? `${count(members.data.length, "member")} · ${t("Who can open the dashboard, and what they can do", "من يدخل لوحة التحكم، وما الذي يستطيع فعله")}`
          : undefined
      }
    >
      <Load query={roles}>
        {(list) => (
          <Load query={members}>
            {(people) => <Members members={people} roles={list} />}
          </Load>
        )}
      </Load>
    </Page>
  );
};

export default Team;
