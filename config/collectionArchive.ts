/** Reversible storefront decisions. Content versions, membership and SEO research
 * remain in the project when a landing page is taken out of public discovery. */
export const ARCHIVED_COLLECTIONS:readonly {path:string;title:string;reason:string;reopenWhen:string}[]=[
  {
    path:'/collections/costume-belts',
    title:'Costume Belts',
    reason:'Сейчас покупателю доступно мало разных моделей поясов. Часть карточек показывает пояс в составе костюма.',
    reopenWhen:'Вернуться к странице, когда появятся новые модели и владелец подтвердит, что выбора хватает для самостоятельной коллекции.',
  },
];

export function isArchivedCollectionPath(href:string){
  const path=href.split(/[?#]/,1)[0].replace(/\/$/,'');
  return ARCHIVED_COLLECTIONS.some(collection=>collection.path===path);
}
