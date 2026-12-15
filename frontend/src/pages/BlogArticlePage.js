import React from "react";
import { Link, useParams } from "react-router-dom";
import PublicLayout from "../components/PublicLayout";
import SeoHead from "../components/SeoHead";
import {
  BLOG_POSTS,
  findBlogBySlug,
  findSolutionBySlug,
  getArticleSchema,
  getBreadcrumbSchema,
} from "../seo/seoHelpers";

export default function BlogArticlePage() {
  const { slug } = useParams();
  const post = findBlogBySlug(slug);

  if (!post) {
    return (
      <PublicLayout>
        <SeoHead
          title="Article Not Found | QunicApp Blog"
          description="Browse mobile shop software guides and tutorials on the QunicApp blog."
          canonicalPath="/blog"
          noIndex={true}
        />
        <section className="qn-seo-section">
          <div className="container text-center py-5">
            <h1 className="qn-seo-h1">Guide Not Found</h1>
            <p className="qn-seo-lead mx-auto" style={{ maxWidth: 560 }}>
              The article you requested could not be found. Browse our latest mobile shop
              software and IMEI inventory guides instead.
            </p>
            <Link to="/blog" className="qn-seo-btn-primary">
              Back to QunicApp Blog
            </Link>
          </div>
        </section>
      </PublicLayout>
    );
  }

  const relatedLinks = (post.links || []).map((lnk) => {
    const found = findSolutionBySlug(lnk.path);
    return {
      path: lnk.path,
      label: lnk.label,
      subtitle: (found && found.shortName) || "QunicApp Solution",
    };
  });

  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);

  const schemas = [
    getArticleSchema(post),
    getBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: post.h1 || post.title, path: `/blog/${post.slug}` },
    ]),
  ];

  return (
    <PublicLayout>
      {({ openDemoModal }) => (
        <>
          <SeoHead
            title={post.title}
            description={post.description}
            canonicalPath={`/blog/${post.slug}`}
            ogType="article"
            ogImage={post.image}
            schemas={schemas}
          />

          <section className="qn-seo-hero">
            <div className="container">
              <nav aria-label="Breadcrumb" className="qn-seo-breadcrumb">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <Link to="/blog">Blog</Link>
                <span aria-hidden="true">/</span>
                <span>{post.category}</span>
              </nav>

              <div className="row justify-content-center">
                <div className="col-lg-9">
                  <div className="qn-seo-badge">
                    {post.category} • {post.readTime}
                  </div>
                  <h1 className="qn-seo-h1">{post.h1 || post.title}</h1>
                  <p className="qn-seo-lead mb-3">{post.excerpt}</p>
                  <div className="small text-secondary fw-semibold">
                    Published {post.publishedAt} • By QunicApp Retail Engineering Team
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="qn-seo-section">
            <div className="container">
              <div className="row justify-content-center">
                <div className="col-lg-9">
                  <div className="qn-seo-screenshot-frame mb-5">
                    <img
                      src={post.image}
                      alt={post.imageAlt}
                      width="1200"
                      height="675"
                      loading="eager"
                      decoding="async"
                      className="qn-seo-screenshot-img"
                    />
                    <div className="qn-seo-screenshot-caption">{post.imageAlt}</div>
                  </div>

                  <article className="qn-blog-article-body">
                    {(post.sections || []).map((section) => (
                      <section key={section.heading}>
                        <h2>{section.heading}</h2>
                        <p>{section.body}</p>
                      </section>
                    ))}
                  </article>

                  {relatedLinks.length > 0 && (
                    <div className="mt-5 p-4 bg-white border rounded-4">
                      <h2 className="fs-4 fw-bold mb-2">
                        Recommended QunicApp Modules for This Workflow
                      </h2>
                      <p className="text-secondary small mb-3">
                        Put these workflows into practice inside your mobile shop or service center:
                      </p>
                      <div className="row g-3">
                        {relatedLinks.map((lnk) => (
                          <div key={lnk.path} className="col-md-4">
                            <Link to={lnk.path} className="qn-seo-related-card">
                              <div>
                                <strong>{lnk.subtitle}</strong>
                                <span>{lnk.label}</span>
                              </div>
                              <span className="qn-seo-related-cta">Explore Module →</span>
                            </Link>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="qn-seo-cta-band mt-5 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
                    <div>
                      <h2>Ready to upgrade your mobile shop software?</h2>
                      <p>
                        Book a live walkthrough of QunicApp or explore pre-configured POS and barcode
                        hardware packages.
                      </p>
                    </div>
                    <div className="d-flex flex-wrap gap-2 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-light fw-bold px-4 py-2"
                        onClick={openDemoModal}
                      >
                        Book Free Demo
                      </button>
                      <Link to="/book-order" className="btn btn-outline-light fw-bold px-4 py-2">
                        Hardware Store
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="qn-seo-section alt">
            <div className="container">
              <div className="qn-seo-section-head">
                <h2>More Guides from QunicApp</h2>
                <p>Keep exploring mobile store inventory, repair, and billing best practices.</p>
              </div>
              <div className="row g-4">
                {otherPosts.map((other) => (
                  <div key={other.slug} className="col-md-4">
                    <Link to={`/blog/${other.slug}`} className="qn-seo-related-card">
                      <div>
                        <strong>{other.title}</strong>
                        <span>{other.excerpt}</span>
                      </div>
                      <span className="qn-seo-related-cta">Read Article →</span>
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </PublicLayout>
  );
}
