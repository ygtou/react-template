import type { TableColumnsType } from 'antd'
import type { DeptInfo, RoleInfo, UserInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, Modal, Radio, Select, Space, Switch, Table, Tree, TreeSelect } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { treeselectDept } from '@/api/system/dept'
import {
  addUser,
  changeUserStatus,
  delUser,
  getUser,
  listUser,
  optionUserRoles,
  resetUserPwd,
  updateUser,
} from '@/api/system/user'
import { AuthButton } from '@/components/AuthButton'
import { useDictItem } from '@/hooks/useDict'
import { hasPermission } from '@/utils/auth'
import { confirm } from '@/utils/confirm'

export const Route = createFileRoute('/_auth/system/user/')({
  component: UserPage,
})

interface Query {
  pageNum: number
  pageSize: number
  userName?: string
  phonenumber?: string
  status?: string
  deptId?: number
}

export function UserPage() {
  const { message, modal } = App.useApp()
  const statusDict = useDictItem('sys_normal_disable')
  const sexDict = useDictItem('sys_user_sex')
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<UserInfo[]>([])
  const [total, setTotal] = useState(0)
  const [deptTree, setDeptTree] = useState<DeptInfo[]>([])
  const [roles, setRoles] = useState<RoleInfo[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState<Query>({ pageNum: 1, pageSize: 10 })
  const [open, setOpen] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [form] = Form.useForm<Partial<UserInfo>>()

  async function loadDepts() {
    setDeptTree((await treeselectDept()) ?? [])
  }

  async function loadUsers(next = query) {
    setLoading(true)
    try {
      const res = await listUser({ ...next })
      setRows(res?.rows ?? [])
      setTotal(res?.total ?? 0)
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDepts()
    void loadUsers()
  }, [])

  async function openCreate() {
    form.resetFields()
    form.setFieldsValue({ sex: '0', status: '0', roleIds: [] })
    const res = await optionUserRoles()
    setRoles(res?.roles ?? [])
    setIsEdit(false)
    setOpen(true)
  }

  async function openEdit(row: UserInfo) {
    form.resetFields()
    const res = await optionUserRoles()
    setRoles(res?.roles ?? [])
    const detail = await getUser(row.userId)
    form.setFieldsValue({ ...detail, roleIds: detail.roleIds ?? [] })
    setIsEdit(true)
    setOpen(true)
  }

  async function submit() {
    const values = await form.validateFields()
    if (isEdit) {
      const payload = { ...values }
      delete payload.password
      await updateUser(payload)
      message.success('修改成功')
    }
    else {
      await addUser(values)
      message.success('新增成功')
    }
    setOpen(false)
    void loadUsers()
  }

  async function onDelete(row?: UserInfo) {
    const ids = row ? String(row.userId) : selectedIds.join(',')
    if (!ids)
      return
    try {
      await confirm(modal, '确认删除选中的用户吗？')
    }
    catch {
      return
    }
    await delUser(ids)
    message.success('删除成功')
    void loadUsers()
  }

  async function onStatusChange(row: UserInfo, checked: boolean) {
    const next = checked ? '0' : '1'
    try {
      await confirm(modal, `确认将该用户设为${next === '0' ? '正常' : '停用'}吗？`)
      await changeUserStatus(row.userId, next)
      message.success('修改成功')
      void loadUsers()
    }
    catch {
      // 取消时不改状态
    }
  }

  async function onResetPwd(row: UserInfo) {
    let password = ''
    await modal.confirm({
      title: `重置用户 ${row.userName} 的密码`,
      content: <Input.Password placeholder="请输入新密码" onChange={e => password = e.target.value} />,
      onOk: async () => {
        if (!password.trim())
          throw new Error('密码不能为空')
        await resetUserPwd(row.userId, password)
        message.success('重置成功')
      },
    })
  }

  const columns: TableColumnsType<UserInfo> = useMemo(() => [
    { title: '编号', dataIndex: 'userId', width: 70 },
    { title: '用户名', dataIndex: 'userName' },
    { title: '昵称', dataIndex: 'nickName' },
    { title: '部门', render: (_, row) => row.dept?.deptName || '-' },
    { title: '手机号', dataIndex: 'phonenumber' },
    {
      title: '状态',
      width: 90,
      render: (_, row) => (
        <Switch
          checked={row.status === '0'}
          disabled={!hasPermission('system:user:edit')}
          onChange={checked => void onStatusChange(row, checked)}
        />
      ),
    },
    { title: '创建时间', dataIndex: 'createTime', minWidth: 160 },
    {
      title: '操作',
      width: 240,
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <AuthButton perm="system:user:edit" type="link" size="small" onClick={() => void openEdit(row)}>修改</AuthButton>
          <AuthButton perm="system:user:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
          <AuthButton perm="system:user:resetPwd" type="link" size="small" onClick={() => void onResetPwd(row)}>重置密码</AuthButton>
        </Space>
      ),
    },
  ], [statusDict])

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <div style={{ width: 240, flexShrink: 0, background: 'var(--bg-card, #fff)', padding: 12, borderRadius: 8 }}>
        <Tree
          treeData={deptTree as never}
          fieldNames={{ title: 'deptName', key: 'deptId', children: 'children' }}
          defaultExpandAll
          selectedKeys={query.deptId ? [query.deptId] : []}
          onSelect={(keys) => {
            const deptId = keys[0] != null ? Number(keys[0]) : undefined
            const next = { ...query, deptId, pageNum: 1 }
            setQuery(next)
            void loadUsers(next)
          }}
        />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Form
          layout="inline"
          style={{ marginBottom: 16, rowGap: 12 }}
          onFinish={() => {
            const next = { ...query, pageNum: 1 }
            setQuery(next)
            void loadUsers(next)
          }}
        >
          <Form.Item label="用户名">
            <Input
              allowClear
              placeholder="用户名"
              value={query.userName}
              onChange={e => setQuery({ ...query, userName: e.target.value })}
            />
          </Form.Item>
          <Form.Item label="手机号">
            <Input
              allowClear
              placeholder="手机号"
              value={query.phonenumber}
              onChange={e => setQuery({ ...query, phonenumber: e.target.value })}
            />
          </Form.Item>
          <Form.Item label="状态">
            <Select
              allowClear
              placeholder="状态"
              style={{ width: 140 }}
              value={query.status}
              options={statusDict.list}
              onChange={value => setQuery({ ...query, status: value })}
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <AuthButton perm="system:user:list" type="primary" htmlType="submit">搜索</AuthButton>
              <AuthButton
                perm="system:user:list"
                onClick={() => {
                  const next: Query = { pageNum: 1, pageSize: query.pageSize }
                  setQuery(next)
                  void loadUsers(next)
                }}
              >
                重置
              </AuthButton>
              <AuthButton perm="system:user:add" type="primary" onClick={() => void openCreate()}>新增</AuthButton>
              <AuthButton perm="system:user:remove" danger disabled={!selectedIds.length} onClick={() => void onDelete()}>删除</AuthButton>
            </Space>
          </Form.Item>
        </Form>

        <Table
          rowKey="userId"
          loading={loading}
          columns={columns}
          dataSource={rows}
          rowSelection={{
            selectedRowKeys: selectedIds,
            onChange: keys => setSelectedIds(keys.map(Number)),
          }}
          pagination={{
            current: query.pageNum,
            pageSize: query.pageSize,
            total,
            showSizeChanger: true,
            showTotal: t => `共 ${t} 条`,
            onChange: (page, pageSize) => {
              const next = { ...query, pageNum: page, pageSize }
              setQuery(next)
              void loadUsers(next)
            },
          }}
        />
      </div>

      <Modal
        title={isEdit ? '修改用户' : '新增用户'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => void submit()}
        destroyOnHidden
      >
        <Form form={form} labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
          <Form.Item name="userId" hidden><Input /></Form.Item>
          <Form.Item name="userName" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input disabled={isEdit} />
          </Form.Item>
          <Form.Item name="nickName" label="昵称" rules={[{ required: true, message: '请输入昵称' }]}>
            <Input />
          </Form.Item>
          {!isEdit && (
            <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password />
            </Form.Item>
          )}
          <Form.Item name="deptId" label="部门">
            <TreeSelect
              allowClear
              treeDefaultExpandAll
              placeholder="选择部门"
              treeData={deptTree as never}
              fieldNames={{ label: 'deptName', value: 'deptId', children: 'children' }}
            />
          </Form.Item>
          <Form.Item name="phonenumber" label="手机号"><Input /></Form.Item>
          <Form.Item name="email" label="邮箱"><Input /></Form.Item>
          <Form.Item name="sex" label="性别">
            <Select options={sexDict.list} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Radio.Group options={statusDict.list} />
          </Form.Item>
          <Form.Item name="roleIds" label="角色">
            <Select
              mode="multiple"
              options={roles.map(item => ({ label: item.roleName, value: item.roleId }))}
            />
          </Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
