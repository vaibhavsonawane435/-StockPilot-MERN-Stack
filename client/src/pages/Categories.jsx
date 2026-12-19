import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { errorMessage, get, post, put, remove } from '../services/api';
import {
  date,
  Empty,
  ErrorState,
  Field,
  Loading,
  Modal,
  PageTitle,
  useResource
} from '../components/common';
import Confirm from '../components/Confirm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  description: z.string().max(500)
});
function CategoryForm({ item, close, saved }) {
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: item?.name || '', description: item?.description || '' }
  });
  async function submit(values) {
    try {
      if (item) await put(`/categories/${item._id}`, values);
      else await post('/categories', values);
      saved();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  return (
    <Modal title={item ? 'Edit category' : 'Create category'} close={close}>
      <form className="form-stack" onSubmit={handleSubmit(submit)}>
        <Field label="Category name" error={errors.name?.message}>
          <input {...register('name')} />
        </Field>
        <Field label="Description" error={errors.description?.message}>
          <textarea {...register('description')} rows={3} />
        </Field>
        {error && (
          <div className="inline-error" role="alert">
            {error}
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={close}>
            Cancel
          </button>
          <button disabled={isSubmitting} className="button primary">
            {isSubmitting ? 'Saving…' : 'Save category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export default function Categories() {
  const data = useResource(() => get('/categories'), []);
  const [dialog, setDialog] = useState(null);
  const { user } = useAuth();
  const notify = useToast();
  function saved() {
    setDialog(null);
    data.refresh();
    notify('Category saved');
  }
  async function deleted() {
    await remove(`/categories/${dialog.item._id}`);
    data.refresh();
    notify('Category deleted');
  }
  return (
    <>
      <PageTitle
        eyebrow="Catalog"
        title="Categories"
        description="Organize products into shared categories."
        actions={
          <button className="button primary" onClick={() => setDialog({})}>
            <Plus size={18} /> Create category
          </button>
        }
      />
      <section className="panel">
        {data.loading ? (
          <Loading />
        ) : data.error ? (
          <ErrorState message={data.error} retry={data.refresh} />
        ) : data.data.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <strong>{c.name}</strong>
                    </td>
                    <td>{c.description || '—'}</td>
                    <td>{c.count}</td>
                    <td>{date(c.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          aria-label={`Edit ${c.name}`}
                          onClick={() => setDialog({ item: c })}
                        >
                          <Pencil size={17} />
                        </button>
                        {user.role === 'admin' && (
                          <button
                            aria-label={`Delete ${c.name}`}
                            onClick={() => setDialog({ item: c, deleting: true })}
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No categories yet">Create a category to organize your products.</Empty>
        )}
      </section>
      {dialog && !dialog.deleting && (
        <CategoryForm item={dialog.item} close={() => setDialog(null)} saved={saved} />
      )}
      {dialog?.deleting && (
        <Confirm title="Delete category?" close={() => setDialog(null)} onConfirm={deleted}>
          Delete {dialog.item.name}? Categories containing products cannot be deleted.
        </Confirm>
      )}
    </>
  );
}
