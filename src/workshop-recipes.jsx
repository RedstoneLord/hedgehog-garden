import { useEffect, useId, useRef, useState } from 'react';
import { Glyph } from './art.jsx';
import { GameSelect } from './game-select.jsx';
import { GOODS, RECIPES, recipeUnlocked } from './industry.js';

const pageSize = 8;
const collator = new Intl.Collator('ru');
const normalize = text => text.toLocaleLowerCase('ru').replaceAll('ё','е');
const duration = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 });
const catalog = Object.entries(RECIPES).map(([key,recipe]) => {
  const { label, icon } = GOODS[key];
  const ingredients = Object.entries(recipe.needs);
  const search = normalize([label, ...ingredients.map(([item]) => GOODS[item].label)].join(' '));
  return { key, label, icon, ingredients, search, recipe };
}).sort((a,b) => collator.compare(a.label,b.label));

export function WorkshopRecipes({ id, open, site, state, onChoose, onClose }) {
  const searchId = useId();
  const heading = useRef(null);
  const status = useRef(null);
  const [query, setQuery] = useState('');
  const [ingredient, setIngredient] = useState('all');
  const [page, setPage] = useState(1);
  useEffect(() => {
    if (open) heading.current?.scrollIntoView({ block:matchMedia('(max-width: 540px)').matches ? 'start' : 'nearest' });
  },[open]);
  if (!open) return <div id={id} hidden/>;

  const recipes = catalog.filter(({key,recipe}) => key === site.recipe || recipe.level <= site.level && recipeUnlocked(state,key));
  const ingredients = [...new Set(recipes.flatMap(recipe => recipe.ingredients.map(([item]) => item)))]
    .sort((a,b) => collator.compare(GOODS[a].label,GOODS[b].label));
  const filter = ingredients.includes(ingredient) ? ingredient : 'all';
  const terms = normalize(query.trim()).split(/\s+/);
  const matches = recipes.filter(({recipe,search}) =>
    (filter === 'all' || Object.hasOwn(recipe.needs,filter)) && terms.every(term => search.includes(term)));
  const pages = Math.max(1,Math.ceil(matches.length / pageSize));
  const currentPage = Math.min(page,pages);
  const visible = matches.slice((currentPage - 1) * pageSize,currentPage * pageSize);

  function changePage(next) {
    setPage(next);
    status.current?.focus({ preventScroll:true });
    status.current?.scrollIntoView({ block:'start' });
  }

  return <section className="workshop-catalog" id={id} aria-label="Книга рецептов" onKeyDown={event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }}>
    <header className="recipe-catalog-heading" ref={heading}>
      <h3>Книга рецептов</h3>
      <button type="button" className="pixel-button mini" onClick={onClose}><Glyph name="back"/> К производству</button>
    </header>
    <div className="recipe-filters">
      <label htmlFor={searchId}>Поиск рецептов
        <input id={searchId} type="search" value={query} placeholder="Название или ингредиент" autoComplete="off"
          onChange={event => { setQuery(event.target.value); setPage(1); }}/>
      </label>
      <GameSelect label="Ингредиент" value={filter}
        options={[{value:'all',label:'Все ингредиенты'},...ingredients.map(value => ({value,label:GOODS[value].label}))]}
        onChange={value => { setIngredient(value); setPage(1); }}/>
    </div>
    <p className="recipe-results" tabIndex={-1} ref={status} aria-live="polite">
      {matches.length ? `Найдено: ${matches.length} · Страница ${currentPage} из ${pages}` : 'Рецепты не найдены'}
    </p>
    {visible.length > 0 && <ul className="recipe-cards">
      {visible.map(({key,label,icon,ingredients,recipe}) => <li key={key}>
        <button type="button" className="recipe-card" aria-label={`Выбрать рецепт: ${label}`}
          aria-describedby={`${searchId}-${key}-ingredients ${searchId}-${key}-batch`}
          aria-current={key === site.recipe ? 'true' : undefined} onClick={() => onChoose(key)}>
          <span className="recipe-card-title"><Glyph name={icon}/><strong>{label}</strong>
            {key === site.recipe && <Glyph name="check"/>}
          </span>
          <span id={`${searchId}-${key}-ingredients`} className="recipe-card-ingredients">{ingredients.map(([item,count]) => <span key={item}>
            <Glyph name={GOODS[item].icon}/> {GOODS[item].label} ×{count}
          </span>)}</span>
          <span id={`${searchId}-${key}-batch`} className="recipe-card-meta">Базовая партия ×{recipe.amount} · {duration.format(recipe.ms / 1000)} с</span>
        </button>
      </li>)}
    </ul>}
    {pages > 1 && <nav className="recipe-pages" aria-label="Страницы рецептов">
      <button type="button" className="pixel-button mini" disabled={currentPage === 1}
        onClick={() => changePage(currentPage - 1)}>Назад</button>
      <span>{currentPage} / {pages}</span>
      <button type="button" className="pixel-button mini" disabled={currentPage === pages}
        onClick={() => changePage(currentPage + 1)}>Вперёд</button>
    </nav>}
  </section>;
}
