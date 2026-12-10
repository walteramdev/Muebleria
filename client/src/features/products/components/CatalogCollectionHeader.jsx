const CatalogCollectionHeader = ({
  selectedCategory,
  shortDescription = "",
}) => {
  return (
    <div className="catalog-collection-header--ecommerce">
      <h1 className="catalog-collection-header__title">
        {selectedCategory === "Todos"
          ? "Todas las Piezas"
          : selectedCategory}
      </h1>
      {selectedCategory !== "Todos" && shortDescription && (
        <p
          className="catalog-collection-header__description"
          style={{
            marginTop: "8px",
            maxWidth: "620px",
            color: "var(--color-ink-soft, #6e6259)",
            fontSize: "0.98rem",
          }}
        >
          {shortDescription}
        </p>
      )}
    </div>
  );
};

export default CatalogCollectionHeader;
