import type { TableColumnsType } from 'antd'
import type { DeptInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, InputNumber, Modal, Radio, Space, Table, TreeSelect } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { addDept, delDept, getDept, listDept, updateDept } from '@/api/system/dept'
import { AuthButton } from '@/components/AuthButton'
import { useDictItem } from '@/hooks/useDict'
import { confirm } from '@/utils/confirm'
import { handleTree } from '@/utils/tree'

export const Route = createFileRoute('/_auth/system/dept/')({
  component: DeptPage,
})

interface Query {
  deptName?: string
  status?: string
}

export function DeptPage() {
  const { message, modal } = App.useApp()
  const statusDict = useDictItem('sys_normal_disable')
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<DeptInfo[]>([])
  const [query, setQuery] = useState<Query>({})
  const [open, setOpen] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [form] = Form.useForm<Partial<DeptInfo>>()

  async function loadDepts(next = query) {
    setLoading(true)
    try {
      const list = (await listDept({ ...next })) ?? []
      setRows(handleTree(list as unknown as Record<string, unknown>[], 'deptId', 'parentId') as unknown as DeptInfo[])
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDepts()
  }, [])

  async function openCreate(parentId = 0) {
    form.resetFields()
    form.setFieldsValue({ parentId, orderNum: 1, status: '0' })
    setIsEdit(false)
    setOpen(true)
  }

  async function openEdit(row: DeptInfo) {
    form.resetFields()
    const detail = await getDept(row.deptId!)
    form.setFieldsValue(detail)
    setIsEdit(true)
    setOpen(true)
  }

  async function submit() {
    const values = await form.validateFields()
    if (isEdit) {
      await updateDept(values)
      message.success('修改成功')
    }
    else {
      await addDept(values)
      message.success('新增成功')
    }
    setOpen(false)
    void loadDepts()
  }

  async function onDelete(row: DeptInfo) {
    try {
      await confirm(modal, `确认删除部门「${row.deptName}」吗？`)
    }
    catch {
      return
    }
    await delDept(row.deptId!)
    message.success('删除成功')
    void loadDepts()
  }

  const columns: TableColumnsType<DeptInfo> = useMemo(() => [
    { title: '部门名称', dataIndex: 'deptName', minWidth: 160 },
    { title: '排序', dataIndex: 'orderNum', width: 80 },
    { title: '负责人', dataIndex: 'leader' },
    { title: '电话', dataIndex: 'phone' },
    { title: '状态', dataIndex: 'status', width: 80, render: value => statusDict.valueToLabel[value] ?? value },
    { title: '创建时间', dataIndex: 'createTime', minWidth: 160 },
    {
      title: '操作',
      width: 220,
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <AuthButton perm="system:dept:add" type="link" size="small" onClick={() => void openCreate(row.deptId)}>新增</AuthButton>
          <AuthButton perm="system:dept:edit" type="link" size="small" onClick={() => void openEdit(row)}>修改</AuthButton>
          <AuthButton perm="system:dept:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
        </Space>
      ),
    },
  ], [statusDict])

  return (
    <div>
      <Form layout="inline" style={{ marginBottom: 16, rowGap: 12 }} onFinish={() => void loadDepts(query)}>
        <Form.Item label="部门名称">
          <Input allowClear value={query.deptName} onChange={e => setQuery({ ...query, deptName: e.target.value })} />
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
            <AuthButton perm="system:dept:list" type="primary" htmlType="submit">搜索</AuthButton>
            <AuthButton
              perm="system:dept:list"
              onClick={() => {
                setQuery({})
                void loadDepts({})
              }}
            >
              重置
            </AuthButton>
            <AuthButton perm="system:dept:add" type="primary" onClick={() => void openCreate()}>新增</AuthButton>
          </Space>
        </Form.Item>
      </Form>

      <Table
        rowKey="deptId"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={false}
        expandable={{ defaultExpandAllRows: true }}
      />

      <Modal title={isEdit ? '修改部门' : '新增部门'} open={open} onCancel={() => setOpen(false)} onOk={() => void submit()} destroyOnHidden>
        <Form form={form} labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
          <Form.Item name="deptId" hidden><Input /></Form.Item>
          <Form.Item name="parentId" label="上级部门">
            <TreeSelect
              allowClear
              treeDefaultExpandAll
              placeholder="选择上级部门"
              treeData={[{ deptId: 0, deptName: '主类目', children: rows } as never]}
              fieldNames={{ label: 'deptName', value: 'deptId', children: 'children' }}
            />
          </Form.Item>
          <Form.Item name="deptName" label="部门名称" rules={[{ required: true, message: '请输入部门名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="orderNum" label="显示排序" rules={[{ required: true, message: '请输入显示排序' }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="leader" label="负责人"><Input /></Form.Item>
          <Form.Item name="phone" label="联系电话"><Input /></Form.Item>
          <Form.Item name="email" label="邮箱"><Input /></Form.Item>
          <Form.Item name="status" label="状态">
            <Radio.Group options={statusDict.list} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
