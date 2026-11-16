import type { TableColumnsType } from 'antd'
import type { MenuInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, InputNumber, Modal, Radio, Space, Table, TreeSelect } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { addMenu, delMenu, getMenu, listMenu, updateMenu } from '@/api/system/menu'
import { AuthButton } from '@/components/AuthButton'
import { useDictItem } from '@/hooks/useDict'
import { confirm } from '@/utils/confirm'
import { handleTree } from '@/utils/tree'

export const Route = createFileRoute('/_auth/system/menu/')({
  component: MenuPage,
})

interface Query {
  menuName?: string
  status?: string
}

export function MenuPage() {
  const { message, modal } = App.useApp()
  const statusDict = useDictItem('sys_normal_disable')
  const visibleDict = useDictItem('sys_show_hide')
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<MenuInfo[]>([])
  const [query, setQuery] = useState<Query>({})
  const [open, setOpen] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [form] = Form.useForm<Partial<MenuInfo>>()
  const menuType = Form.useWatch('menuType', form)

  async function loadMenus(next = query) {
    setLoading(true)
    try {
      const list = (await listMenu({ ...next })) ?? []
      setRows(handleTree(list as unknown as Record<string, unknown>[], 'menuId', 'parentId') as unknown as MenuInfo[])
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadMenus()
  }, [])

  async function openCreate(parentId = 0) {
    form.resetFields()
    form.setFieldsValue({
      parentId,
      orderNum: 1,
      menuType: 'C',
      isFrame: 1,
      isCache: 0,
      visible: '0',
      status: '0',
      icon: '#',
    })
    setIsEdit(false)
    setOpen(true)
  }

  async function openEdit(row: MenuInfo) {
    form.resetFields()
    const detail = await getMenu(row.menuId)
    form.setFieldsValue(detail)
    setIsEdit(true)
    setOpen(true)
  }

  async function submit() {
    const values = await form.validateFields()
    if (isEdit) {
      await updateMenu(values)
      message.success('修改成功')
    }
    else {
      await addMenu(values)
      message.success('新增成功')
    }
    setOpen(false)
    void loadMenus()
  }

  async function onDelete(row: MenuInfo) {
    try {
      await confirm(modal, `确认删除菜单「${row.menuName}」吗？`)
    }
    catch {
      return
    }
    await delMenu(row.menuId)
    message.success('删除成功')
    void loadMenus()
  }

  const columns: TableColumnsType<MenuInfo> = useMemo(() => [
    { title: '菜单名称', dataIndex: 'menuName', minWidth: 160 },
    { title: '图标', dataIndex: 'icon', width: 90 },
    { title: '排序', dataIndex: 'orderNum', width: 70 },
    { title: '权限标识', dataIndex: 'perms', minWidth: 160 },
    { title: '组件路径', dataIndex: 'component', minWidth: 180 },
    {
      title: '类型',
      width: 80,
      render: (_, row) => ({ M: '目录', C: '菜单', F: '按钮' }[row.menuType || ''] || row.menuType),
    },
    { title: '状态', dataIndex: 'status', width: 80, render: value => statusDict.valueToLabel[value] ?? value },
    { title: '可见', dataIndex: 'visible', width: 80, render: value => visibleDict.valueToLabel[value] ?? value },
    {
      title: '操作',
      width: 220,
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <AuthButton perm="system:menu:add" type="link" size="small" onClick={() => void openCreate(row.menuId)}>新增</AuthButton>
          <AuthButton perm="system:menu:edit" type="link" size="small" onClick={() => void openEdit(row)}>修改</AuthButton>
          <AuthButton perm="system:menu:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
        </Space>
      ),
    },
  ], [statusDict, visibleDict])

  return (
    <div>
      <Form
        layout="inline"
        style={{ marginBottom: 16, rowGap: 12 }}
        onFinish={() => void loadMenus(query)}
      >
        <Form.Item label="菜单名称">
          <Input allowClear value={query.menuName} onChange={e => setQuery({ ...query, menuName: e.target.value })} />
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
            <AuthButton perm="system:menu:list" type="primary" htmlType="submit">搜索</AuthButton>
            <AuthButton
              perm="system:menu:list"
              onClick={() => {
                setQuery({})
                void loadMenus({})
              }}
            >
              重置
            </AuthButton>
            <AuthButton perm="system:menu:add" type="primary" onClick={() => void openCreate()}>新增</AuthButton>
          </Space>
        </Form.Item>
      </Form>

      <Table
        rowKey="menuId"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={false}
        expandable={{ defaultExpandAllRows: true }}
      />

      <Modal title={isEdit ? '修改菜单' : '新增菜单'} open={open} onCancel={() => setOpen(false)} onOk={() => void submit()} destroyOnHidden width={640}>
        <Form form={form} labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
          <Form.Item name="menuId" hidden><Input /></Form.Item>
          <Form.Item name="parentId" label="上级菜单">
            <TreeSelect
              allowClear
              treeDefaultExpandAll
              placeholder="选择上级菜单"
              treeData={[{ menuId: 0, menuName: '主类目', children: rows } as never]}
              fieldNames={{ label: 'menuName', value: 'menuId', children: 'children' }}
            />
          </Form.Item>
          <Form.Item name="menuType" label="菜单类型">
            <Radio.Group
              options={[
                { label: '目录', value: 'M' },
                { label: '菜单', value: 'C' },
                { label: '按钮', value: 'F' },
              ]}
            />
          </Form.Item>
          <Form.Item name="menuName" label="菜单名称" rules={[{ required: true, message: '请输入菜单名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="orderNum" label="显示排序" rules={[{ required: true, message: '请输入显示排序' }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          {menuType !== 'F' && (
            <Form.Item name="path" label="路由地址">
              <Input />
            </Form.Item>
          )}
          {menuType === 'C' && (
            <Form.Item name="component" label="组件路径">
              <Input placeholder="如 system/user/index" />
            </Form.Item>
          )}
          {menuType !== 'M' && (
            <Form.Item name="perms" label="权限标识">
              <Input placeholder="如 system:user:list" />
            </Form.Item>
          )}
          {menuType !== 'F' && (
            <Form.Item name="icon" label="图标">
              <Input />
            </Form.Item>
          )}
          {menuType !== 'F' && (
            <Form.Item name="isFrame" label="是否外链">
              <Radio.Group
                options={[
                  { label: '是', value: 0 },
                  { label: '否', value: 1 },
                ]}
              />
            </Form.Item>
          )}
          {menuType === 'C' && (
            <Form.Item name="isCache" label="是否缓存">
              <Radio.Group
                options={[
                  { label: '缓存', value: 0 },
                  { label: '不缓存', value: 1 },
                ]}
              />
            </Form.Item>
          )}
          {menuType !== 'F' && (
            <Form.Item name="visible" label="显示状态">
              <Radio.Group options={visibleDict.list} />
            </Form.Item>
          )}
          <Form.Item name="status" label="菜单状态">
            <Radio.Group options={statusDict.list} />
          </Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
