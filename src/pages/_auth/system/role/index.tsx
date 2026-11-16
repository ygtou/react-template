import type { TableColumnsType } from 'antd'
import type { DataNode } from 'antd/es/tree'
import type { MenuInfo, RoleInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, InputNumber, Modal, Radio, Space, Switch, Table, Tree } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import {
  addRole,
  changeRoleStatus,
  delRole,
  getRole,
  listRole,
  roleMenuTreeselect,
  updateRole,
} from '@/api/system/role'
import { AuthButton } from '@/components/AuthButton'
import { useDictItem } from '@/hooks/useDict'
import { hasPermission } from '@/utils/auth'
import { confirm } from '@/utils/confirm'

export const Route = createFileRoute('/_auth/system/role/')({
  component: RolePage,
})

interface Query {
  pageNum: number
  pageSize: number
  roleName?: string
  roleKey?: string
  status?: string
}

function toTreeData(menus: MenuInfo[]): DataNode[] {
  return menus.map(item => ({
    title: item.menuName,
    key: item.menuId,
    children: item.children ? toTreeData(item.children) : undefined,
  }))
}

export function RolePage() {
  const { message, modal } = App.useApp()
  const statusDict = useDictItem('sys_normal_disable')
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<RoleInfo[]>([])
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState<Query>({ pageNum: 1, pageSize: 10 })
  const [open, setOpen] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [form] = Form.useForm<Partial<RoleInfo>>()
  const [menuTree, setMenuTree] = useState<DataNode[]>([])
  const [checkedKeys, setCheckedKeys] = useState<number[]>([])
  const [checkStrictly, setCheckStrictly] = useState(true)

  async function loadRoles(next = query) {
    setLoading(true)
    try {
      const res = await listRole({ ...next })
      setRows(res?.rows ?? [])
      setTotal(res?.total ?? 0)
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadRoles()
  }, [])

  async function loadMenus(roleId = 0) {
    const res = await roleMenuTreeselect(roleId)
    setMenuTree(toTreeData(res?.menus ?? []))
    setCheckedKeys(res?.checkedKeys ?? [])
  }

  async function openCreate() {
    form.resetFields()
    form.setFieldsValue({ roleSort: 1, status: '0', menuCheckStrictly: 1 })
    setCheckStrictly(true)
    await loadMenus(0)
    setIsEdit(false)
    setOpen(true)
  }

  async function openEdit(row: RoleInfo) {
    form.resetFields()
    const detail = await getRole(row.roleId)
    form.setFieldsValue(detail)
    setCheckStrictly(detail.menuCheckStrictly !== 0)
    await loadMenus(row.roleId)
    setIsEdit(true)
    setOpen(true)
  }

  async function submit() {
    const values = await form.validateFields()
    const payload = { ...values, menuIds: checkedKeys, menuCheckStrictly: checkStrictly ? 1 : 0 }
    if (isEdit) {
      await updateRole(payload)
      message.success('修改成功')
    }
    else {
      await addRole(payload)
      message.success('新增成功')
    }
    setOpen(false)
    void loadRoles()
  }

  async function onDelete(row?: RoleInfo) {
    const ids = row ? String(row.roleId) : selectedIds.join(',')
    if (!ids)
      return
    try {
      await confirm(modal, '确认删除选中的角色吗？')
    }
    catch {
      return
    }
    await delRole(ids)
    message.success('删除成功')
    void loadRoles()
  }

  async function onStatusChange(row: RoleInfo, checked: boolean) {
    const next = checked ? '0' : '1'
    try {
      await confirm(modal, `确认将该角色设为${next === '0' ? '正常' : '停用'}吗？`)
      await changeRoleStatus(row.roleId, next)
      message.success('修改成功')
      void loadRoles()
    }
    catch {
      // cancelled
    }
  }

  const columns: TableColumnsType<RoleInfo> = useMemo(() => [
    { title: '编号', dataIndex: 'roleId', width: 70 },
    { title: '角色名称', dataIndex: 'roleName' },
    { title: '权限字符', dataIndex: 'roleKey' },
    { title: '显示顺序', dataIndex: 'roleSort', width: 100 },
    {
      title: '状态',
      width: 90,
      render: (_, row) => (
        <Switch
          checked={row.status === '0'}
          disabled={!hasPermission('system:role:edit')}
          onChange={checked => void onStatusChange(row, checked)}
        />
      ),
    },
    { title: '创建时间', dataIndex: 'createTime', minWidth: 160 },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <AuthButton perm="system:role:edit" type="link" size="small" onClick={() => void openEdit(row)}>修改</AuthButton>
          <AuthButton perm="system:role:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
        </Space>
      ),
    },
  ], [])

  return (
    <div>
      <Form
        layout="inline"
        style={{ marginBottom: 16, rowGap: 12 }}
        onFinish={() => {
          const next = { ...query, pageNum: 1 }
          setQuery(next)
          void loadRoles(next)
        }}
      >
        <Form.Item label="角色名称">
          <Input allowClear value={query.roleName} onChange={e => setQuery({ ...query, roleName: e.target.value })} />
        </Form.Item>
        <Form.Item label="权限字符">
          <Input allowClear value={query.roleKey} onChange={e => setQuery({ ...query, roleKey: e.target.value })} />
        </Form.Item>
        <Form.Item label="状态">
          <Radio.Group
            value={query.status}
            options={[{ label: '全部', value: '' }, ...statusDict.list]}
            onChange={e => setQuery({ ...query, status: e.target.value || undefined })}
          />
        </Form.Item>
        <Form.Item>
          <Space>
            <AuthButton perm="system:role:list" type="primary" htmlType="submit">搜索</AuthButton>
            <AuthButton
              perm="system:role:list"
              onClick={() => {
                const next: Query = { pageNum: 1, pageSize: query.pageSize }
                setQuery(next)
                void loadRoles(next)
              }}
            >
              重置
            </AuthButton>
            <AuthButton perm="system:role:add" type="primary" onClick={() => void openCreate()}>新增</AuthButton>
            <AuthButton perm="system:role:remove" danger disabled={!selectedIds.length} onClick={() => void onDelete()}>删除</AuthButton>
          </Space>
        </Form.Item>
      </Form>

      <Table
        rowKey="roleId"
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
            void loadRoles(next)
          },
        }}
      />

      <Modal title={isEdit ? '修改角色' : '新增角色'} open={open} onCancel={() => setOpen(false)} onOk={() => void submit()} destroyOnHidden width={640}>
        <Form form={form} labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
          <Form.Item name="roleId" hidden><Input /></Form.Item>
          <Form.Item name="roleName" label="角色名称" rules={[{ required: true, message: '请输入角色名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="roleKey" label="权限字符" rules={[{ required: true, message: '请输入权限字符' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="roleSort" label="显示顺序" rules={[{ required: true, message: '请输入显示顺序' }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Radio.Group options={statusDict.list} />
          </Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea /></Form.Item>
          <Form.Item label="菜单权限">
            <Tree
              checkable
              defaultExpandAll
              treeData={menuTree}
              checkedKeys={checkedKeys}
              checkStrictly={checkStrictly}
              onCheck={(keys) => {
                const list = Array.isArray(keys) ? keys : keys.checked
                setCheckedKeys(list.map(Number))
              }}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
