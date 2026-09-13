// import React, { useState, useEffect } from 'react';
// import { 
//   db, 
//   collection, 
//   onSnapshot, 
//   addDoc, 
//   deleteDoc, 
//   doc, 
//   updateDoc, 
//   serverTimestamp,
//   query,
//   orderBy
// } from '../firebase';
// import { 
//   Plus, 
//   Trash2, 
//   CheckCircle, 
//   Circle, 
//   ShoppingBag, 
//   Search, 
//   Tag, 
//   AlertCircle,
//   Database,
//   CloudOff,
//   LogOut,
//   Settings
// } from 'lucide-react';

// const CATEGORIES = ['Produce', 'Dairy & Eggs', 'Bakery', 'Meat & Seafood', 'Pantry', 'Beverages', 'Frozen', 'Other'];

// export default function GroceryList({ user, isDemo, isConfigured, onOpenConfigModal, onSignOut }) {
//   const [items, setItems] = useState([]);
//   const [newItemName, setNewItemName] = useState('');
//   const [newItemQty, setNewItemQty] = useState('1');
//   const [newItemCategory, setNewItemCategory] = useState('Produce');
//   const [searchQuery, setSearchQuery] = useState('');
//   const [selectedCategory, setSelectedCategory] = useState('All');
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [dbConnected, setDbConnected] = useState(false);

//   // Firestore subscription for collection "list"
//   useEffect(() => {
//     if (isDemo || !isConfigured || !db) {
//       // Fallback local items for Demo Mode or before Firebase config is set
//       const savedLocal = localStorage.getItem('demo_grocery_list');
//       if (savedLocal) {
//         try {
//           setItems(JSON.parse(savedLocal));
//         } catch (e) {
//           setItems(getDefaultDemoItems());
//         }
//       } else {
//         const defaults = getDefaultDemoItems();
//         setItems(defaults);
//         localStorage.setItem('demo_grocery_list', JSON.stringify(defaults));
//       }
//       setLoading(false);
//       setDbConnected(false);
//       return;
//     }

//     setLoading(true);
//     setError(null);

//     // Explicitly target collection "list" as requested by user
//     const listRef = collection(db, 'list');
//     const q = query(listRef, orderBy('createdAt', 'desc'));

//     const unsubscribe = onSnapshot(
//       q,
//       (snapshot) => {
//         const fetchedItems = snapshot.docs.map((docSnap) => {
//           const data = docSnap.data();
//           return {
//             id: docSnap.id,
//             name: data.name || 'Unnamed Item',
//             quantity: data.quantity || 1,
//             category: data.category || 'Other',
//             completed: Boolean(data.completed),
//             createdAt: data.createdAt ? data.createdAt.toDate() : new Date(),
//           };
//         });
//         setItems(fetchedItems);
//         setLoading(false);
//         setDbConnected(true);
//       },
//       (err) => {
//         console.error("Firestore onSnapshot error for 'list' collection:", err);
//         setError("Could not sync with Firestore collection 'list'. Please check Firebase Security Rules or config.");
//         setLoading(false);
//         setDbConnected(false);
//       }
//     );

//     return () => unsubscribe();
//   }, [isDemo, isConfigured]);

//   const getDefaultDemoItems = () => [
//     { id: 'demo-1', name: 'Fresh Apples', quantity: 6, category: 'Produce', completed: false, createdAt: new Date() },
//     { id: 'demo-2', name: 'Whole Milk 1L', quantity: 2, category: 'Dairy & Eggs', completed: true, createdAt: new Date() },
//     { id: 'demo-3', name: 'Sourdough Bread', quantity: 1, category: 'Bakery', completed: false, createdAt: new Date() },
//   ];

//   const handleAddItem = async (e) => {
//     e.preventDefault();
//     if (!newItemName.trim()) return;

//     const itemData = {
//       name: newItemName.trim(),
//       quantity: newItemQty || '1',
//       category: newItemCategory,
//       completed: false,
//     };

//     if (isDemo || !isConfigured || !dbConnected) {
//       const newItem = {
//         ...itemData,
//         id: 'demo-' + Date.now(),
//         createdAt: new Date(),
//       };
//       const updated = [newItem, ...items];
//       setItems(updated);
//       localStorage.setItem('demo_grocery_list', JSON.stringify(updated));
//       setNewItemName('');
//       setNewItemQty('1');
//       return;
//     }

//     try {
//       // Add to Firestore collection named "list"
//       await addDoc(collection(db, 'list'), {
//         ...itemData,
//         createdAt: serverTimestamp(),
//       });
//       setNewItemName('');
//       setNewItemQty('1');
//     } catch (err) {
//       console.error("Error adding document to 'list':", err);
//       setError("Failed to add item to Firestore collection 'list'. " + err.message);
//     }
//   };

//   const handleToggleComplete = async (item) => {
//     if (isDemo || !isConfigured || !dbConnected) {
//       const updated = items.map(i => i.id === item.id ? { ...i, completed: !i.completed } : i);
//       setItems(updated);
//       localStorage.setItem('demo_grocery_list', JSON.stringify(updated));
//       return;
//     }

//     try {
//       const itemRef = doc(db, 'list', item.id);
//       await updateDoc(itemRef, {
//         completed: !item.completed
//       });
//     } catch (err) {
//       console.error("Error updating document in 'list':", err);
//     }
//   };

//   const handleDeleteItem = async (id) => {
//     if (isDemo || !isConfigured || !dbConnected) {
//       const updated = items.filter(i => i.id !== id);
//       setItems(updated);
//       localStorage.setItem('demo_grocery_list', JSON.stringify(updated));
//       return;
//     }

//     try {
//       await deleteDoc(doc(db, 'list', id));
//     } catch (err) {
//       console.error("Error deleting document from 'list':", err);
//     }
//   };

//   // Filtering
//   const filteredItems = items.filter(item => {
//     const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
//     const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
//     return matchesSearch && matchesCat;
//   });

//   const completedCount = items.filter(i => i.completed).length;

//   return (
//     <div className="grocery-container">
//       {/* Header Bar */}
//       <header className="app-header">
//         <div className="brand-info">
//           <div className="brand-icon">
//             <ShoppingBag size={24} />
//           </div>
//           <div>
//             <h1>Grocery Hub</h1>
//             <p className="db-badge-line">
//               {dbConnected ? (
//                 <span className="badge badge-success">
//                   <Database size={13} /> Firestore (`list` collection)
//                 </span>
//               ) : (
//                 <span className="badge badge-warning">
//                   <CloudOff size={13} /> {isDemo ? 'Demo Local Mode' : 'Offline / Standalone'}
//                 </span>
//               )}
//             </p>
//           </div>
//         </div>

//         <div className="user-controls">
//           <div className="user-profile">
//             <span className="user-email">{user ? (user.email || 'User') : 'Demo User'}</span>
//           </div>
//           <button className="btn-icon-text" onClick={onOpenConfigModal} title="Firebase Settings">
//             <Settings size={18} />
//           </button>
//           <button className="btn-icon-text danger" onClick={onSignOut} title="Sign Out">
//             <LogOut size={18} />
//             <span>Sign Out</span>
//           </button>
//         </div>
//       </header>

//       {/* Main Content Layout */}
//       <main className="grocery-main">
//         {error && (
//           <div className="notice-banner error mb-4">
//             <AlertCircle size={18} />
//             <span>{error}</span>
//           </div>
//         )}

//         {/* Add Item Form */}
//         <section className="card add-item-card">
//           <h3>Add New Grocery Item</h3>
//           <form onSubmit={handleAddItem} className="add-item-form">
//             <div className="form-grid">
//               <div className="form-group span-2">
//                 <label>Item Name</label>
//                 <input
//                   type="text"
//                   placeholder="e.g. Organic Bananas, Almond Milk..."
//                   value={newItemName}
//                   onChange={(e) => setNewItemName(e.target.value)}
//                   required
//                 />
//               </div>

//               <div className="form-group">
//                 <label>Quantity</label>
//                 <input
//                   type="text"
//                   placeholder="e.g. 2, 500g, 1 pack"
//                   value={newItemQty}
//                   onChange={(e) => setNewItemQty(e.target.value)}
//                   required
//                 />
//               </div>

//               <div className="form-group">
//                 <label>Category</label>
//                 <select 
//                   value={newItemCategory} 
//                   onChange={(e) => setNewItemCategory(e.target.value)}
//                 >
//                   {CATEGORIES.map(cat => (
//                     <option key={cat} value={cat}>{cat}</option>
//                   ))}
//                 </select>
//               </div>
//             </div>

//             <button type="submit" className="btn-primary mt-3">
//               <Plus size={18} /> Add to List
//             </button>
//           </form>
//         </section>

//         {/* Controls: Search & Category filter */}
//         <section className="filter-bar">
//           <div className="search-box">
//             <Search size={18} className="search-icon" />
//             <input 
//               type="text" 
//               placeholder="Search grocery items..." 
//               value={searchQuery}
//               onChange={(e) => setSearchQuery(e.target.value)}
//             />
//           </div>

//           <div className="category-pills">
//             <button 
//               className={`pill ${selectedCategory === 'All' ? 'active' : ''}`}
//               onClick={() => setSelectedCategory('All')}
//             >
//               All
//             </button>
//             {CATEGORIES.map(cat => (
//               <button
//                 key={cat}
//                 className={`pill ${selectedCategory === cat ? 'active' : ''}`}
//                 onClick={() => setSelectedCategory(cat)}
//               >
//                 {cat}
//               </button>
//             ))}
//           </div>
//         </section>

//         {/* Grocery Items List */}
//         <section className="card list-card">
//           <div className="list-card-header">
//             <h3>Grocery List ({items.length})</h3>
//             <span className="completion-stats">
//               {completedCount} of {items.length} completed
//             </span>
//           </div>

//           {loading ? (
//             <div className="loading-state">
//               <div className="spinner" />
//               <p>Fetching grocery list from Firebase collection "list"...</p>
//             </div>
//           ) : filteredItems.length === 0 ? (
//             <div className="empty-state">
//               <ShoppingBag size={48} className="empty-icon" />
//               <h4>No grocery items found</h4>
//               <p>
//                 {searchQuery || selectedCategory !== 'All' 
//                   ? 'No items match your active filters.' 
//                   : 'Your grocery list is empty. Add some items above!'}
//               </p>
//             </div>
//           ) : (
//             <ul className="items-list">
//               {filteredItems.map(item => (
//                 <li key={item.id} className={`item-row ${item.completed ? 'completed' : ''}`}>
//                   <button 
//                     className="toggle-btn"
//                     onClick={() => handleToggleComplete(item)}
//                     title={item.completed ? 'Mark pending' : 'Mark completed'}
//                   >
//                     {item.completed ? (
//                       <CheckCircle className="icon-check" size={22} />
//                     ) : (
//                       <Circle className="icon-unchecked" size={22} />
//                     )}
//                   </button>

//                   <div className="item-details">
//                     <span className="item-name">{item.name}</span>
//                     <div className="item-meta">
//                       <span className="qty-badge">Qty: {item.quantity}</span>
//                       <span className="category-tag">
//                         <Tag size={12} /> {item.category}
//                       </span>
//                     </div>
//                   </div>

//                   <button 
//                     className="btn-delete"
//                     onClick={() => handleDeleteItem(item.id)}
//                     title="Delete item"
//                   >
//                     <Trash2 size={18} />
//                   </button>
//                 </li>
//               ))}
//             </ul>
//           )}
//         </section>
//       </main>
//     </div>
//   );
// }
