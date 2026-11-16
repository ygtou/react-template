import type { TableColumnsType } from 'antd'
import type { DictTypeInfo } from '@/types/system'
import { createFileRoute } from '@tanstack/react-router'
import { App, Form, Input, Modal, Radio, Space, Table } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { addDictType, delDictType, getDictType, listDictType, updateDictType } from '@/api/system/dict'
import { AuthButton } from '@/components/AuthButton'
import { useDictItem } from '@/hooks/useDict'
import { router } from '@/router'
import { confirm } from '@/utils/confirm'

export const Route = createFileRoute('/_auth/system/dict/')({
  component: DictTypePage,
})

interface Query {
  pageNum: number
  pageSize: number
  dictName?: string
  dictType?: string
  status?: string
}

export function DictTypePage() {
  const { message, modal } = App.useApp()
  const statusDict = useDictItem('sys_normal_disable')
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<DictTypeInfo[]>([])
  const [total, setTotal] = useState(0)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [query, setQuery] = useState<Query>({ pageNum: 1, pageSize: 10 })
  const [open, setOpen] = useState(false)
  const [isEdit, setIsEdit] = useState(false)
  const [form] = Form.useForm<Partial<DictTypeInfo>>()

  async function loadList(next = query) {
    setLoading(true)
    try {
      const res = await listDictType({ ...next })
      setRows(res?.rows ?? [])
      setTotal(res?.total ?? 0)
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadList()
  }, [])

  async function openCreate() {
    form.resetFields()
    form.setFieldsValue({ status: '0' })
    setIsEdit(false)
    setOpen(true)
  }

  async function openEdit(row: DictTypeInfo) {
    form.resetFields()
    form.setFieldsValue(await getDictType(row.dictId))
    setIsEdit(true)
    setOpen(true)
  }

  async function submit() {
    const values = await form.validateFields()
    if (isEdit) {
      await updateDictType(values)
      message.success('修改成功')
    }
    else {
      await addDictType(values)
      message.success('新增成功')
    }
    setOpen(false)
    void loadList()
  }

  async function onDelete(row?: DictTypeInfo) {
    const ids = row ? String(row.dictId) : selectedIds.join(',')
    if (!ids)
      return
    try {
      await confirm(modal, '确认删除选中的字典类型吗？')
    }
    catch {
      return
    }
    await delDictType(ids)
    message.success('删除成功')
    void loadList()
  }

  const columns: TableColumnsType<DictTypeInfo> = useMemo(() => [
    { title: '编号', dataIndex: 'dictId', width: 80 },
    { title: '字典名称', dataIndex: 'dictName' },
    {
      title: '字典类型',
      dataIndex: 'dictType',
      render: (value: string, row) => (
        <a onClick={() => void router.navigate({ to: '/system/dict-data/index/$dictId', params: { dictId: String(row.dictId) } })}>
          {value}
        </a>
      ),
    },
    { title: '状态', dataIndex: 'status', width: 80, render: value => statusDict.valueToLabel[value] ?? value },
    { title: '备注', dataIndex: 'remark' },
    { title: '创建时间', dataIndex: 'createTime', minWidth: 160 },
    {
      title: '操作',
      width: 180,
      fixed: 'right',
      render: (_, row) => (
        <Space>
          <AuthButton perm="system:dict:edit" type="link" size="small" onClick={() => void openEdit(row)}>修改</AuthButton>
          <AuthButton perm="system:dict:remove" type="link" size="small" danger onClick={() => void onDelete(row)}>删除</AuthButton>
        </Space>
      ),
    },
  ], [statusDict])

  return (
    <div>
      <Form
        layout="inline"
        style={{ marginBottom: 16, rowGap: 12 }}
        onFinish={() => {
          const next = { ...query, pageNum: 1 }
          setQuery(next)
          void loadList(next)
        }}
      >
        <Form.Item label="字典名称">
          <Input allowClear value={query.dictName} onChange={e => setQuery({ ...query, dictName: e.target.value })} />
        </Form.Item>
        <Form.Item label="字典类型">
          <Input allowClear value={query.dictType} onChange={e => setQuery({ ...query, dictType: e.target.value })} />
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
            <AuthButton perm="system:dict:list" type="primary" htmlType="submit">搜索</AuthButton>
            <AuthButton
              perm="system:dict:list"
              onClick={() => {
                const next: Query = { pageNum: 1, pageSize: query.pageSize }
                setQuery(next)
                void loadList(next)
              }}
            >
              重置
            </AuthButton>
            <AuthButton perm="system:dict:add" type="primary" onClick={() => void openCreate()}>新增</AuthButton>
            <AuthButton perm="system:dict:remove" danger disabled={!selectedIds.length} onClick={() => void onDelete()}>删除</AuthButton>
          </Space>
        </Form.Item>
      </Form>

      <Table
        rowKey="dictId"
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
            void loadList(next)
          },
        }}
      />

      <Modal title={isEdit ? '修改字典类型' : '新增字典类型'} open={open} onCancel={() => setOpen(false)} onOk={() => void submit()} destroyOnHidden>
        <Form form={form} labelCol={{ span: 5 }} style={{ marginTop: 16 }}>
          <Form.Item name="dictId" hidden><Input /></Form.Item>
          <Form.Item name="dictName" label="字典名称" rules={[{ required: true, message: '请输入字典名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="dictType" label="字典类型" rules={[{ required: true, message: '请输入字典类型' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Radio.Group options={statusDict.list} />
          </Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea /></Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
