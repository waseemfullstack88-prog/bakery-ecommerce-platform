import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Star, CheckCircle, XCircle, Loader2 } from 'lucide-react';

const fetchReviews = async () => {
  const querySnapshot = await getDocs(collection(db, 'reviews'));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const updateReviewStatus = async ({ reviewId, status }) => {
  const reviewRef = doc(db, 'reviews', reviewId);
  await updateDoc(reviewRef, { 
    status, 
    isApproved: status === 'Approved' 
  });
};

const Reviews = () => {
  const queryClient = useQueryClient();

  const { data: reviews = [], isLoading, isError } = useQuery({
    queryKey: ['reviews'],
    queryFn: fetchReviews
  });

  const mutation = useMutation({
    mutationFn: updateReviewStatus,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reviews'] })
  });

  const handleStatus = (reviewId, newStatus) => {
    mutation.mutate({ reviewId, status: newStatus });
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem' }}>Reviews & Ratings</h1>
        <p style={{ color: 'var(--color-text-muted)' }}>Moderate customer reviews for your products.</p>
      </div>
      <div className="glass" style={{ padding: '1rem', overflowX: 'auto' }}>
        {isLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
            <Loader2 className="animate-spin" size={40} color="var(--color-primary)" />
          </div>
        ) : isError ? (
           <div style={{ padding: '2rem', textAlign: 'center', color: '#ef4444' }}>
             Failed to load reviews from database.
           </div>
        ) : (
          <table className="custom-table" style={{ minWidth: '800px' }}>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Product</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((rev, i) => (
                <tr key={rev.id || i}>
                  <td style={{ fontWeight: '600' }}>{rev.userName || 'Guest'}</td>
                  <td>{rev.productName || 'Unknown Product'}</td>
                  <td>
                    <div style={{ display: 'flex', color: '#f59e0b' }}>
                      {[...Array(5)].map((_, index) => (
                        <Star key={index} size={16} fill={index < (rev.rating || 0) ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                  </td>
                  <td style={{ maxWidth: '300px', fontStyle: 'italic', color: 'var(--color-text-muted)' }}>"{rev.comment}"</td>
                  <td>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem',
                      background: rev.status === 'Approved' ? 'rgba(34,197,94,0.1)' : rev.status === 'Rejected' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                      color: rev.status === 'Approved' ? '#15803d' : rev.status === 'Rejected' ? '#b91c1c' : '#b45309'
                    }}>
                      {rev.status || 'Pending'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        title="Approve Review"
                        onClick={() => handleStatus(rev.id, 'Approved')} 
                        style={{ background: 'none', border: 'none', color: '#15803d', cursor: 'pointer', opacity: rev.status === 'Approved' ? 0.3 : 1 }}
                      >
                        <CheckCircle size={20}/>
                      </button>
                      <button 
                        title="Reject Review"
                        onClick={() => handleStatus(rev.id, 'Rejected')} 
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', opacity: rev.status === 'Rejected' ? 0.3 : 1 }}
                      >
                        <XCircle size={20}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                    No reviews found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Reviews;
